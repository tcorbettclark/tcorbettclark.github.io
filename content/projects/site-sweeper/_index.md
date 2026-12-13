## What is it?

A command-line tool to sweep all the pages of a website. It checks for broken links, canonical tag problems, and title, description and heading issues, takes screenshots, and generates sitemap data.

![Site Sweeper demo output](demo.svg)

## Features

- **Crawl & traverse** — recursively follows all internal links from a starting URL
- **Broken link detection** — identifies internal pages returning 4xx/5xx status codes
- **Canonical tag validation** — checks for missing, mismatched, or malformed `<link rel="canonical">` tags
- **Title, description & heading checks** — verifies that every page has a unique, sensibly sized `<title>` and meta description, a single `<h1>`, and no skipped heading levels
- **Non-canonical link detection** — flags internal links that point to non-canonical URLs (e.g. linking to `/page` when the canonical is `/page/`)
- **External link checking** — optionally verifies that external links are reachable
- **Screenshots** — captures page screenshots at configurable viewport sizes (mobile, tablet, desktop, desktop-lg)
- **Canonical links file** — writes a list of canonicalised internal paths for sitemap generation

For details, see the [GitHub repository](https://github.com/tcorbettclark/site-sweeper).
