#!/usr/bin/env -S DYLD_LIBRARY_PATH=/opt/homebrew/lib uv run --script
# (may need DYLD_LIBRARY_PATH=/usr/local/lib on Apple intel).
# (may need DYLD_LIBRARY_PATH=/opt/homebrew/lib on Apple silicon).

# /// script
# requires-python = ">=3.13"
# dependencies = [
#     "aiohttp>=3.12,<3.15",
#     "jinja2>=3.1,<4",
#     "markdown-it-py>=3.0,<5",
#     "mdit-py-plugins>=0.4,<0.7",
#     "pydantic>=2.13,<3",
#     "pydantic-settings>=2.15,<3",
#     "user-agents>=2.2,<3",
#     "utidylib>=0.10,<2",
#     "watchfiles>=1.0,<2",
# ]
# ///

import asyncio
import base64
import filecmp
import glob
import hashlib
import logging
import os
import pathlib
import re
import shutil
import ssl
import tempfile

import aiohttp
import aiohttp.abc
import aiohttp.web
import jinja2
import markdown_it
import tomllib
import user_agents
import watchfiles
from mdit_py_plugins.anchors import anchors_plugin as markdown_anchors_plugin
from mdit_py_plugins.attrs import (
    attrs_block_plugin as markdown_attrs_block_plugin,
)
from mdit_py_plugins.attrs import attrs_plugin as markdown_attrs_plugin
from mdit_py_plugins.deflist import deflist_plugin as markdown_deflist_plugin
from mdit_py_plugins.dollarmath import dollarmath_plugin as markdown_math_plugin
from mdit_py_plugins.footnote import footnote_plugin as markdown_footnote_plugin
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator
from pydantic_settings import (
    BaseSettings,
    CliSettingsSource,
    SettingsConfigDict,
    TomlConfigSettingsSource,
)

# Configure Logging.
logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(message)s")
logging.getLogger("watchfiles.main").setLevel(
    logging.WARNING
)  # Stop watchfiles from logging file changes, as we do it instead.


_ANSI_CODES = {
    "red": "\x1b[31m",
    "green": "\x1b[32m",
    "yellow": "\x1b[33m",
    "blue": "\x1b[34m",
    "magenta": "\x1b[35m",
    "cyan": "\x1b[36m",
}


def log(message, *, level=logging.INFO, colour=None):
    if colour:
        code = _ANSI_CODES.get(colour)
        if code:
            message = f"{code}{message}\x1b[0m"
    logger.log(msg=message, level=level)


def abort(message):
    log(message, level=logging.ERROR, colour="red")
    log("Aborting!", level=logging.ERROR, colour="red")
    quit()


SCRIPT_DIR = pathlib.Path(__file__).resolve().parent


class TidyConfig(BaseModel):
    """[tidy] section: options for the tidy pass (utidylib)."""

    model_config = ConfigDict(extra="forbid")
    indent: bool = True
    wrap: int = Field(120, ge=0)
    drop_empty_elements: bool = False
    wrap_sections: bool = False
    warn_proprietary_attributes: bool = False


class BuildConfig(BaseModel):
    """[build] section: template rendering and output handling."""

    model_config = ConfigDict(extra="forbid")
    working_file_regex: str = r"\_.*"
    template_extensions: list[str] = [".html", ".xml", ".txt"]


class ServerConfig(BaseModel):
    """[server] section: local preview server."""

    model_config = ConfigDict(extra="forbid")
    host: str = "localhost"
    port: int = Field(8000, ge=1, le=65535)
    pem_dir: pathlib.Path | None = SCRIPT_DIR

    def find_pem_pair(self) -> tuple[pathlib.Path, pathlib.Path] | None:
        """Find the mkcert-style cert/key pair in pem_dir.

        mkcert writes hostname.pem and hostname-key.pem; we look for a
        *.pem whose matching *-key.pem sits next to it. Returns None
        when pem_dir is None (HTTPS disabled) or no pair is found, and
        raises ValueError when more than one pair is found.
        """
        if self.pem_dir is None:
            return None
        pairs = []
        for cert in sorted(self.pem_dir.glob("*.pem")):
            if cert.name.endswith("-key.pem"):
                continue
            key = cert.with_name(cert.stem + "-key.pem")
            if key.exists():
                pairs.append((cert, key))
        if len(pairs) > 1:
            names = ", ".join(f"{cert} + {key}" for cert, key in pairs)
            raise ValueError(
                f"Multiple pem pairs found in {self.pem_dir}: {names}"
            )
        return pairs[0] if pairs else None


class Config(BaseSettings):
    """Effective settings for a build.

    Constructed once in main(), then threaded through run(), Builder,
    Server, and the startup log. Values come from command-line switches
    (--content-dir, --build.working-file-regex, ...), awg.toml next to
    this script, or the built-in defaults above, in that order of
    precedence. Relative path values resolve against this script's
    directory.
    """

    model_config = SettingsConfigDict(
        cli_parse_args=True,
        cli_kebab_case=True,
        cli_hide_none_type=True,
        extra="forbid",
    )
    content_dir: pathlib.Path
    output_dir: pathlib.Path
    build: BuildConfig = BuildConfig()
    server: ServerConfig = ServerConfig()
    tidy: TidyConfig = TidyConfig()

    @classmethod
    def settings_customise_sources(
        cls,
        settings_cls,
        init_settings,
        env_settings,
        dotenv_settings,
        file_secret_settings,
    ):
        # Sources in priority order. Env/dotenv/secrets are deliberately
        # excluded so stray environment variables cannot override config.
        return (
            CliSettingsSource(settings_cls),
            init_settings,
            TomlConfigSettingsSource(settings_cls, toml_file=SCRIPT_DIR / "awg.toml"),
        )

    @model_validator(mode="after")
    def _resolve_relative_paths(self):
        for name in ("content_dir", "output_dir"):
            value = getattr(self, name)
            if not value.is_absolute():
                setattr(self, name, SCRIPT_DIR / value)
        pem_dir = self.server.pem_dir
        if pem_dir is not None and not pem_dir.is_absolute():
            self.server.pem_dir = SCRIPT_DIR / pem_dir
        return self

    @property
    def tidy_options(self) -> dict[str, str | int]:
        """Tidy options as utidylib string values ("yes"/"no")."""
        t = self.tidy
        return {
            "indent": "yes" if t.indent else "no",
            "wrap": t.wrap,
            "drop_empty_elements": "yes" if t.drop_empty_elements else "no",
            "wrap_sections": "yes" if t.wrap_sections else "no",
            "warn_proprietary_attributes": (
                "yes" if t.warn_proprietary_attributes else "no"
            ),
        }


class _RelativeEnvironment(jinja2.Environment):
    """Make template loading relative to the directory of the source filename.

    See: https://jinja.palletsprojects.com/en/stable/api/#jinja2.Environment.join_path
    """

    def join_path(self, template, parent):
        template_to_load = template
        from_template = parent  # Relative to FileSystemLoader's base directory.
        return os.path.normpath(
            os.path.join(os.path.dirname(from_template), template_to_load)
        )


def heading_slug(title):
    """Anchor id for a heading, e.g. "Step 1 — Feature selection" ->
    "step-1-feature-selection".

    Matches the slugify() in toc.js, so that a heading's id is the same
    whether it is set here or later, client-side, by that script.
    """
    return re.sub(r"[^\w]+", "-", title.strip().lower()).strip("-")


class Builder:
    def __init__(self, config):
        self.config = config
        self.content_dir = config.content_dir
        self.working_dir = pathlib.Path(tempfile.mkdtemp())
        self.output_dir = config.output_dir
        self.working_file_regex = re.compile(config.build.working_file_regex)
        self.template_extensions = config.build.template_extensions
        self._log(f"Working files match regex: {config.build.working_file_regex}")
        self._log(
            "Template files have extension(s): "
            + ", ".join(config.build.template_extensions)
        )

    def _log(self, message, *paths):
        tmp = [str(p.relative_to(self.working_dir)) for p in paths]
        log(message.format(*tmp), colour="green")

    def _is_working_filename(self, filename):
        return self.working_file_regex.match(pathlib.Path(filename).name) is not None

    def _is_template_filename(self, filename):
        # A template file has a non-working filename with a template extension.
        p = pathlib.Path(filename)
        return p.suffix in self.template_extensions and not self._is_working_filename(p)

    def create_fresh_output_directory(self):
        self._log(f"Using content from: {self.content_dir}")
        shutil.rmtree(self.working_dir)
        shutil.copytree(self.content_dir, self.working_dir)
        self._log("Cloned content into fresh working directory")

    def _add_template_data(self, env):
        for filename in glob.glob(
            "**/*.toml", root_dir=self.working_dir, recursive=True
        ):
            filename = self.working_dir / filename
            self._log("Reading template data from: {}", filename)
            with filename.open("rb") as f:
                data = tomllib.load(f)
            overlap = set(data.keys()).intersection(env.globals.keys())
            if overlap:
                abort(f"Duplicated key(s) in template data: {', '.join(overlap)}")
            env.globals.update(data)

    def _add_markdown_filter(self, env):
        def render_markdown(source):
            md = markdown_it.MarkdownIt(
                "commonmark",
                {"typographer": True},
            )
            md.use(markdown_footnote_plugin)
            md.use(
                markdown_anchors_plugin,
                min_level=1,
                max_level=3,
                slug_func=heading_slug,
            )
            md.use(markdown_math_plugin)
            md.use(markdown_attrs_plugin, spans=True)
            md.use(markdown_attrs_block_plugin)
            md.use(markdown_deflist_plugin)
            md.enable(["replacements", "smartquotes", "table"])
            return md.render(source)

        @jinja2.pass_context
        def convert_markdown(context, value):
            # Always relative to template file.
            markdown_filename = (
                self.working_dir / pathlib.Path(context.name).parent / value
            )
            self._log("Converted markdown from: {}", markdown_filename)
            with markdown_filename.open() as f:
                return render_markdown(f.read())

        @jinja2.pass_context
        def convert_markdown_with_jinja(context, value):
            # Render the Markdown as a Jinja template first, so includes resolve
            # relative to the Markdown file, then convert the result to HTML.
            markdown_filename = (
                self.working_dir / pathlib.Path(context.name).parent / value
            )
            template_name = (pathlib.Path(context.name).parent / value).as_posix()
            self._log("Converted markdown with Jinja from: {}", markdown_filename)
            template = context.environment.get_template(template_name)
            return render_markdown(template.render(context.get_all()))

        env.filters["markdown"] = convert_markdown
        env.filters["markdown_with_jinja"] = convert_markdown_with_jinja

    def _add_sha_filter(self, env):
        algorithms = {
            "256": hashlib.sha256,
            "384": hashlib.sha384,
            "512": hashlib.sha512,
        }

        @jinja2.pass_context
        def make_sha(context, value, algorithm="384"):
            assert algorithm in algorithms
            value = pathlib.Path(value)
            if value.is_absolute():
                # Absolute, so combine with output_dir.
                filename = self.working_dir / value.relative_to("/")
            else:
                # Relative, so use directory of calling template file.
                filename = self.working_dir / pathlib.Path(context.name).parent / value
            return base64.b64encode(
                algorithms[algorithm](filename.read_bytes()).digest()
            ).decode()

        env.filters["sha"] = make_sha

    def _add_rel_to_abs_path_filter(self, env):
        @jinja2.pass_context
        def rel_to_abs_path(context, value):
            template_dir = pathlib.Path(context.name).parent
            # normpath drops a trailing slash, so remember an explicit one and
            # restore it: the slash is meaningful in a URL.
            trailing_slash = value.endswith("/")
            resolved = os.path.normpath(pathlib.Path(template_dir) / value)
            path = "/" + resolved
            if trailing_slash and not path.endswith("/"):
                path += "/"
            return path

        env.filters["rel_to_abs_path"] = rel_to_abs_path

    def _add_canonical_filter(self, env):
        @jinja2.pass_context
        def canonical(context, base_url):
            path = context.get("_output_path", context.name)
            if path == "index.html":
                path = ""
            elif path.endswith("/index.html"):
                path = path[: -len("index.html")]
            base_url = base_url.rstrip("/")
            return f"{base_url}/{path}"

        env.filters["canonical"] = canonical

    def render_templates(self):
        loader = jinja2.FileSystemLoader(self.working_dir)
        env = _RelativeEnvironment(loader=loader)
        self._add_template_data(env)
        self._add_markdown_filter(env)
        self._add_sha_filter(env)
        self._add_rel_to_abs_path_filter(env)
        self._add_canonical_filter(env)
        template_filenames = env.list_templates(filter_func=self._is_template_filename)
        for template_filename in template_filenames:
            template = env.get_template(template_filename)
            p = self.working_dir / template_filename
            with open(p, "w") as f:
                f.write(template.render(_output_path=template_filename))
            self._log("Rendered template: {}", p)

    def remove_working_files(self):
        n_files = 0
        n_dirs = 0
        for root, dirs, files in self.working_dir.walk(top_down=False):
            for name in files:
                p = root / name
                if self._is_working_filename(p):
                    n_files += 1
                    p.unlink()
            for name in dirs:
                p = root / name
                if len(list(p.iterdir())) == 0:
                    n_dirs += 1
                    os.rmdir(p)
        self._log(
            f"Removed {n_files} working files and {n_dirs} empty directories from output directory"
        )

    def tidy_html_files(self):
        try:
            import tidy
        except Exception as e:
            log(
                "Unable to load libtidy (html-tidy).\n"
                "Check your library paths LD_LIBRARY_PATH / DYLD_LIBRARY_PATH.\n"
                "See also first line of this program.",
                colour="red",
            )
            log(f"  (Exception: {str(e)})", colour="red")
            return
        for root, dirs, files in self.working_dir.walk():
            for name in files:
                p = root / name
                if p.suffix == ".html":
                    doc = tidy.parse(str(p), **self.config.tidy_options)
                    errors = doc.get_errors()
                    if errors:
                        for e in errors:
                            self._log(f"Html-tidy found problem in {{}}: {e}", p)
                        output_filename = p.with_suffix(".tidy.html")
                        self._log(
                            "Not updating file, but see tidy version in: {}",
                            output_filename,
                        )
                    else:
                        output_filename = p
                        self._log("Html-tidy ok: {}", p)
                    with open(output_filename, "w") as fp:
                        fp.write(doc.gettext())

    def publish_to_output(self):
        # Names never copied to / removed from the output directory.
        ignored_names = filecmp.DEFAULT_IGNORES + [".DS_Store"]

        def publish(dcmp, working_path):
            assert len(dcmp.common_funny) == 0  # TODO
            assert len(dcmp.funny_files) == 0  # TODO
            output_path = self.output_dir / working_path.relative_to(self.working_dir)
            for name in dcmp.left_only:
                wp, op = working_path / name, output_path / name
                if wp.is_dir():
                    # Copy whole new directory trees (dircmp's subdirs only covers
                    # directories common to both trees, so a bare mkdir would leave
                    # the contents unpublished until the next rebuild).
                    self._log("Adding new directory: {}", wp)
                    shutil.copytree(
                        wp, op, ignore=shutil.ignore_patterns(*ignored_names)
                    )
                elif wp.is_file():
                    self._log("Adding new file: {}", wp)
                    shutil.copyfile(wp, op)

            for name in dcmp.right_only:
                wp, op = working_path / name, output_path / name
                if op.is_dir():
                    if op.exists():
                        shutil.rmtree(op)
                elif op.is_file():
                    self._log("Removing file: {}", wp)
                    if op.exists():
                        op.unlink()

            for name in dcmp.diff_files:
                wp, op = working_path / name, output_path / name
                self._log("Modifying existing file: {}", wp)
                shutil.copyfile(wp, op)

            n_deltas = len(dcmp.left_only) + len(dcmp.right_only) + len(dcmp.diff_files)
            for name, sub_dcmp in dcmp.subdirs.items():
                n_deltas += publish(sub_dcmp, working_path / name)
            return n_deltas

        self.output_dir.mkdir(exist_ok=True)
        n_deltas = publish(
            filecmp.dircmp(
                self.working_dir,
                self.output_dir,
                ignore=ignored_names,
            ),
            self.working_dir,
        )
        if n_deltas > 0:
            self._log(f"Total number of changes to files and directories: {n_deltas}")
            self._log(f"Updated: {self.output_dir}")
        else:
            self._log(f"No changes required to: {self.output_dir}")
        return n_deltas > 0

    def rebuild(self):
        self.create_fresh_output_directory()
        self.render_templates()
        self.remove_working_files()
        self.tidy_html_files()
        return self.publish_to_output()

    def cleanup(self):
        self._log("Removing tempory working directory")
        shutil.rmtree(self.working_dir)


class _ServerAccessLogger(aiohttp.abc.AbstractAccessLogger):
    # Use a hand-crafted aiohttp access logger to better control the detail.
    # In particular, to unpack the User-Agent string if present.

    def log(self, request, response, time):
        try:
            ua = user_agents.parse(request.headers["User-Agent"])
            browser = ua.browser.family
            version = ua.browser.version_string
            if version:
                browser += "-" + version
            device = ua.device.family
            log(
                f"Completed request from client {browser} on {device}: {request.path}",
                colour="yellow",
            )
        except KeyError:
            # Because "User-Agent" was not provided in the request header.
            log(
                f"Completed request from client: {request.path}",
                colour="yellow",
            )


class Server:
    def __init__(self, config):
        self.config = config
        self.directory = config.output_dir
        self.host = config.server.host
        self.port = config.server.port
        pem_pair = config.server.find_pem_pair()
        if pem_pair:
            self.certfile, self.keyfile = pem_pair
        else:
            self.certfile = self.keyfile = None
        self.web_sockets = set()

    def _log(self, message):
        log(message, colour="blue")

    async def signal_hot_reloaders(self):
        self._log(f"Signalling to {len(self.web_sockets)} hot reloaders")
        for ws in list(self.web_sockets):
            await ws.send_str("reload")

    async def _close_hot_reloaders(self):
        self._log(f"Closing {len(self.web_sockets)} hot reloaders")
        for ws in list(self.web_sockets):
            await ws.close()

    def _add_permissive_cores(self, app):
        # Agree to serving up content to any origin.
        # Mostly for edge-case testing, e.g. serving on localhost and accessing files on 127.0.0.1.
        async def permissive_cors_for_testing(request, response):
            response.headers["Access-Control-Allow-Origin"] = "*"
            # Mark every response as served by AWG so the in-browser hot
            # reloader can detect the dev server (rather than guessing from the
            # hostname, which breaks under e.g. container-machine forwarding).
            response.headers["X-Served-By"] = "awg"

        app.on_response_prepare.append(permissive_cors_for_testing)

    async def _serve_file(self, request):
        rel_path = request.match_info.get("path", "")
        file_path = (pathlib.Path(self.directory) / rel_path).resolve()
        directory_resolved = pathlib.Path(self.directory).resolve()

        if not file_path.is_relative_to(directory_resolved):
            raise aiohttp.web.HTTPNotFound()

        if file_path.is_dir():
            file_path = file_path / "index.html"

        if file_path.is_file():
            return aiohttp.web.FileResponse(file_path)

        path_404 = directory_resolved / "404.html"
        if path_404.is_file():
            return aiohttp.web.FileResponse(path_404, status=404)
        raise aiohttp.web.HTTPNotFound()

    async def start(self):
        async def websocket_handler(request):
            ws = aiohttp.web.WebSocketResponse()
            self.web_sockets.add(ws)
            await ws.prepare(request)
            self._log("New hot reloader connected")
            try:
                async for msg in ws:
                    if msg.type == aiohttp.WSMsgType.TEXT:
                        if msg.data != "keep-alive-ping":
                            self._log(
                                f"Received unexpected message over hot reloader websocket: {msg.data}"
                            )
            finally:
                self._log("Hot reloader closed")
                await ws.close()
                self.web_sockets.remove(ws)
            return ws

        app = aiohttp.web.Application()
        self._add_permissive_cores(app)
        app.router.add_get("/ws", websocket_handler)
        app.router.add_get("/{path:.*}", self._serve_file)
        self._runner = aiohttp.web.AppRunner(
            app,
            access_log_class=_ServerAccessLogger,
            access_log=logger,
            handle_signals=False,
            handler_cancellation=True,
        )
        await self._runner.setup()
        ssl_context = None
        if self.certfile and self.keyfile:
            self._log(f"Serving HTTPS (cert: {self.certfile}, key: {self.keyfile})")
            ssl_context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            ssl_context.load_cert_chain(self.certfile, self.keyfile)
            self._log(f"Starting local server on https://{self.host}:{self.port}")
        else:
            if self.config.server.pem_dir is None:
                self._log("Serving HTTP (pem_dir = none)")
            else:
                self._log(
                    f"Serving HTTP (no pem files found in {self.config.server.pem_dir})"
                )
            self._log(f"Starting local server on http://{self.host}:{self.port}")
        site = aiohttp.web.TCPSite(
            self._runner,
            host=self.host,
            port=self.port,
            ssl_context=ssl_context,
        )
        self._log(f"Serving files from: {self.directory}")
        await site.start()

    async def stop(self):
        self._log("Stopping server")
        await self._close_hot_reloaders()
        await self._runner.cleanup()


class Watcher:
    def __init__(self, directory):
        self.directory = directory
        self._change_event = asyncio.Event()

    def _log(self, message, *paths):
        tmp = [str(pathlib.Path(p).relative_to(self.directory)) for p in paths]
        log(message.format(*tmp), colour="magenta")

    async def _start(self):
        async for changes in watchfiles.awatch(self.directory):
            for change, filename in list(changes):
                filename = pathlib.Path(filename)
                if change == watchfiles.Change.added:
                    self._log("Noticed file added: {}", filename)
                elif change == watchfiles.Change.deleted:
                    self._log("Noticed file deleted: {}", filename)
                elif change == watchfiles.Change.modified:
                    self._log("Noticed file modified: {}", filename)
            self._change_event.set()

    async def start(self):
        return asyncio.create_task(self._start())

    async def stop(self):
        pass  # Nothing needs to be done, but keep for symmetry.

    async def wait_for_change(self):
        self._log(f"Watching for changes in: {self.directory}")
        await self._change_event.wait()
        self._change_event.clear()


async def run(config):
    builder = Builder(config)
    watcher = Watcher(config.content_dir)
    server = Server(config)

    builder.rebuild()
    await watcher.start()
    await server.start()
    try:
        while True:
            await watcher.wait_for_change()
            if builder.rebuild():
                await server.signal_hot_reloaders()
    except asyncio.CancelledError:
        # asyncio raises CancelledError on ctrl-c signal
        # (see https://docs.python.org/3/library/asyncio-runner.html#handling-keyboard-interruption).
        # We take responsibility for cleanup and swallow the exception.
        await watcher.stop()
        await server.stop()
        builder.cleanup()
        log("Bye")


def _log_settings(config):
    """Log the effective settings, one per line, grouped by config section."""
    sections = (
        (
            "paths",
            {
                "content_dir": config.content_dir,
                "output_dir": config.output_dir,
            },
        ),
        ("build", config.build.model_dump()),
        ("server", config.server.model_dump()),
        ("tidy", config.tidy_options),
    )
    for section, values in sections:
        log(f"[{section}]", colour="cyan")
        for key, value in values.items():
            log(f"  {key} = {value}", colour="cyan")


def main():
    """AWG = Agnostic Website Generator.

    Builds the site from the effective settings (command-line switches,
    awg.toml next to this script, or built-in defaults — in that order),
    serves it locally, and rebuilds on changes to content. Run with
    --help for the full list of settings.
    """
    try:
        config = Config()
    except (ValidationError, ValueError) as e:
        abort(f"Invalid configuration:\n{e}")
    _log_settings(config)
    asyncio.run(run(config))


if __name__ == "__main__":
    main()
