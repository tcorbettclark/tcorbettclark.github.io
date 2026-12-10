#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""Submit URLs to IndexNow (Bing, Yandex, Seznam, Naver).

With no arguments, submits every URL in the sitemap. Pass URLs to submit
just those. This is only a crawl hint: it does not guarantee indexing, and
Google does not take part in IndexNow.

Run it after the site has actually published, because the engines fetch the
key file over HTTPS before they will believe the submission.
"""

from __future__ import annotations

import argparse
import json
import tomllib
import urllib.error
import urllib.request
from pathlib import Path

CONTENT = Path(__file__).resolve().parent.parent / "content"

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


def site_url() -> str:
    """The site's base URL, from the template data."""
    config = tomllib.loads((CONTENT / "_config.toml").read_text(encoding="utf-8"))
    return config["SITEURL"].rstrip("/")


def sitemap_urls(site: str) -> list[str]:
    """Every URL listed in the sitemap, in file order."""
    data = tomllib.loads((CONTENT / "_sitemap.toml").read_text(encoding="utf-8"))
    return [f"{site}{path}" for path in data["SITEMAP_FILENAMES"]]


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


def submit(site: str, urls: list[str], *, dry_run: bool) -> None:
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
        return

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
    if status not in (200, 202):
        raise SystemExit(1)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("urls", nargs="*", help="URLs to submit (default: the whole sitemap)")
    parser.add_argument("--dry-run", action="store_true", help="print the request, send nothing")
    args = parser.parse_args()

    site = site_url()
    urls = args.urls or sitemap_urls(site)
    print(f"{len(urls)} URL(s) for {site}")
    check_key_file()
    submit(site, urls, dry_run=args.dry_run)


if __name__ == "__main__":
    main()
