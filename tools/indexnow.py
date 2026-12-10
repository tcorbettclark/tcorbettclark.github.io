#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""Submit changed URLs to IndexNow (Bing, Yandex, Seznam, Naver).

With no arguments, submits the sitemap URLs whose published files changed in
docs/ since the submission recorded in tools/indexnow-state.json. Pass URLs to
submit just those, or --all for the whole sitemap.

This is only a crawl hint: it does not guarantee indexing, and Google does not
take part in IndexNow.

Run it after the site has published, because the engines fetch the key file
over HTTPS before they will believe the submission.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import tomllib
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
CONTENT = REPO / "content"
STATE = REPO / "tools/indexnow-state.json"
LOG = REPO / "tools/indexnow-log.jsonl"

# The key is public by design: it is published at <SITE>/<KEY>.txt and the
# engines fetch that file to prove we control the host. Keep the two in step.
KEY = "2a5166ff6de219dd89cb3326b50e178d"

ENDPOINT = "https://api.indexnow.org/indexnow"
MAX_URLS = 10_000

STATUSES = {
    200: "accepted",
    202: "accepted; key validation pending (normal on the first submission to a host)",
    400: "bad request, malformed payload",
    403: "key not valid: is <SITE>/<KEY>.txt live with the key as its content?",
    422: "URLs do not belong to the host, or the key does not match",
    429: "rate limited: wait, and submit only URLs that changed",
}


def git(*args: str) -> str:
    """Run one git command in the repository, returning its stdout."""
    result = subprocess.run(
        ["git", *args], cwd=REPO, capture_output=True, text=True, check=False
    )
    if result.returncode != 0:
        raise SystemExit(f"git {' '.join(args)} failed: {result.stderr.strip()}")
    return result.stdout


def site_url() -> str:
    """The site's base URL, from the template data."""
    config = tomllib.loads((CONTENT / "_config.toml").read_text(encoding="utf-8"))
    return config["SITEURL"].rstrip("/")


def sitemap_paths() -> list[str]:
    """Every path the sitemap lists, in file order."""
    data = tomllib.loads((CONTENT / "_sitemap.toml").read_text(encoding="utf-8"))
    return data["SITEMAP_FILENAMES"]


def url_for_path(path: str) -> str:
    """The URL a published file is served at. Only called with docs/-relative paths."""
    if path == "index.html":
        return "/"
    if path.endswith("/index.html"):
        return "/" + path[: -len("index.html")]
    return f"/{path}"


def changed_paths(since: str, until: str) -> list[str]:
    """Files under docs/ added or modified between two commits."""
    output = git("diff", "--name-only", "--diff-filter=d", since, until, "--", "docs/")
    return [line[len("docs/") :] for line in output.splitlines() if line.startswith("docs/")]


def changed_pages(since: str, until: str) -> dict[str, list[str]]:
    """Changed sitemap paths, in sitemap order, with the docs/ files behind each."""
    grouped: dict[str, list[str]] = {}
    for path in changed_paths(since, until):
        url = url_for_path(path)
        grouped.setdefault(url, []).append(f"docs/{path}")
    return {path: grouped[path] for path in sitemap_paths() if path in grouped}


def doc_commits(since: str, until: str) -> list[str]:
    """The commits in a range which changed published files."""
    output = git("log", "--oneline", "--no-decorate", f"{since}..{until}", "--", "docs/")
    return output.splitlines()


def check_sitemap() -> None:
    """Report drift between the sitemap and what docs/ actually publishes."""
    data = tomllib.loads((CONTENT / "_sitemap.toml").read_text(encoding="utf-8"))
    listed = data["SITEMAP_FILENAMES"]
    excluded = set(data.get("SITEMAP_EXCLUDED", []))
    published = git("ls-files", "docs").splitlines()
    files = {url_for_path(path[len("docs/") :]) for path in published}
    missing = [path for path in listed if path not in files]
    unlisted = sorted(
        url
        for url in files - set(listed) - excluded
        if url.endswith((".html", ".pdf")) or url.endswith("/")
    )
    print(f"{len(listed)} sitemap entries, {len(files)} published URLs")
    print("listed but not published:", missing or "none")
    print("published but not listed: ", unlisted or "none")


def load_state() -> dict:
    """What the last submission recorded, or an empty state on the first run."""
    if not STATE.exists():
        return {}
    return json.loads(STATE.read_text(encoding="utf-8"))


def record(commit: str, urls: list[str], status: int | str) -> None:
    """Log the attempt, and remember the commit to diff against next time."""
    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    with LOG.open("a", encoding="utf-8") as log:
        log.write(
            json.dumps({"at": now, "commit": commit, "status": status, "urls": urls})
            + "\n"
        )
    accepted = status in (200, 202, "marked")
    if accepted:
        STATE.write_text(
            json.dumps({"last_submit": now, "commit": commit, "status": status}, indent=2)
            + "\n",
            encoding="utf-8",
        )
    stamp = now[:19].replace("T", " ")
    message = f"IndexNow: record {status} for {len(urls)} URL(s) at {stamp}"
    git("add", "--", str(STATE.relative_to(REPO)), str(LOG.relative_to(REPO)))
    git("commit", "-m", message)
    print(f"committed: {message}")
    print(f"next run diffs docs/ from {commit[:12] if accepted else 'the same commit'}")


def check_key_file() -> None:
    """Fail early if the key we submit is not the key we publish."""
    path = CONTENT / f"{KEY}.txt"
    if not path.exists():
        raise SystemExit(f"missing {path}")
    if path.read_text(encoding="utf-8").strip() != KEY:
        raise SystemExit(f"{path} does not contain {KEY}")
    print(f"key file ok: {path.name}")


def check_key_live(key_location: str) -> str:
    """What the published key file says about a pending validation."""
    try:
        with urllib.request.urlopen(key_location, timeout=30) as response:
            body = response.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as error:
        return f"key file not served yet (HTTP {error.code}), so validation is waiting on it"
    except urllib.error.URLError as error:
        return f"key file not reachable ({error.reason})"
    if body.strip() == KEY:
        return "key file is live and contains the key, so validation is still in progress"
    return "key file is live but does not contain the key: check what is published"


def submit(site: str, urls: list[str], *, dry_run: bool) -> int:
    """POST one batch of URLs, and explain the response."""
    if len(urls) > MAX_URLS:
        raise SystemExit(f"{len(urls)} URLs exceeds the {MAX_URLS} per request limit")
    key_location = f"{site}/{KEY}.txt"
    body = json.dumps(
        {
            "host": site.split("://", 1)[1],
            "key": KEY,
            "keyLocation": key_location,
            "urlList": urls,
        },
        indent=2,
    )
    print(f"POST {ENDPOINT}")
    print(body)
    if dry_run:
        print("(dry run: nothing sent)")
        return 0

    request = urllib.request.Request(
        ENDPOINT,
        data=body.encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            status = response.status
    except urllib.error.HTTPError as error:
        status = error.code
    print(f"HTTP {status}: {STATUSES.get(status, 'unexpected response')}")
    if status == 202:
        print(check_key_live(key_location))
    return status


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("urls", nargs="*", help="URLs to submit (default: what changed)")
    parser.add_argument("--all", action="store_true", help="submit the whole sitemap")
    parser.add_argument(
        "--mark",
        action="store_true",
        help="record HEAD as the baseline without submitting anything",
    )
    parser.add_argument("--dry-run", action="store_true", help="print the request, send nothing")
    parser.add_argument(
        "--check",
        action="store_true",
        help="report sitemap drift against docs/, and submit nothing",
    )
    args = parser.parse_args()

    site = site_url()
    if args.check:
        check_sitemap()
        return
    head = git("rev-parse", "HEAD").strip()
    state = load_state()

    if args.mark:
        if args.urls or args.all:
            raise SystemExit("--mark submits nothing, so drop the URLs and --all")
        record(head, [], "marked")
        return

    if args.urls:
        urls = args.urls
        print(f"{len(urls)} URL(s) given")
    elif args.all or not state.get("commit"):
        urls = [f"{site}{path}" for path in sitemap_paths()]
        reason = "--all" if args.all else "no recorded submission, so the whole sitemap"
        print(f"{len(urls)} URL(s) for {site} ({reason})")
    else:
        pages = changed_pages(state["commit"], head)
        print(f"{site}: docs/ changed since {state['commit'][:12]} ({state['last_submit']})")
        if not pages:
            print("nothing to submit")
            return
        urls = [f"{site}{path}" for path in pages]
        print(f"{len(urls)} changed URL(s), from:")
        for line in doc_commits(state["commit"], head):
            print(f"  {line}")
        print()
        for path, files in pages.items():
            print(f"  {site}{path}")
            for file in files:
                print(f"    {file}")

    check_key_file()
    status = submit(site, urls, dry_run=args.dry_run)
    if args.dry_run:
        return
    record(head, urls, status)
    if status not in (200, 202):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
