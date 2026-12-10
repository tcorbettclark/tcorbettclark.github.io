This page explains the structure of all the web files, templates, and data to achieve this website.
It also contains notes on hosting, validation, security, selecting libraries, rendering maths and code nicely, making the navigation breadcrumb, choosing colours, creating the favicon and app manifest, making the XML sitemap, adding a draft/wip mode, ...

Hence this page provides _recipes_ for how to achieve the various features of a website.
They are mostly independent of one another, allowing for easy modification, substitution, or ommission (and the agnostic nature of [AWG](awg.html) means that nothing is left behind).

## File structure

Organisational considerations include:

1. The purpose of each file, the relationship with other files, and especially how nearby each file is to related files.
1. When the file is loaded by the templating mechanism (`{% include %}` or `{% extends %}`).
1. When the file is loaded by the browser.
1. Where browsers expect or need to find special files.

This translates into the following principles:

1. Use a flat root directory for all files which browsers expect to see there, such as `robots.txt`, `sitemap.xml`, the app manifest, favicons, etc.
1. Use a flat root directory for all the files loaded by the base template (`_base.html`) on every page. The base template uses absolute paths.
1. Only extend templates from the same directory or in parent directories. So the template hierarchy overlays the file system hierarchy.
1. Otherwise, keep related files together in their own directory. And use relative paths.

Even though it is traditional, I don't organise files by type (all javascript in `/js/`, all css in `/css/`, etc).

The result is quite a few files in the root directory, but with the benefit that they are all visible.
And then each page has its own directory, with child pages in child directories, etc.

The template inheritance hierarchy is simple:

- The base template is in `/_base.html`, and includes `/_header.html` and `/_footer.html`.
- The page template is in `/_page.html`, extends the base template, and adds blocks for the breadcrumb, title, page content, and the "page is draft" additions (see below).
- Most concrete pages then extend the page template (the welcome page being an exception, as it alters the layout to have a sidebar card).

## Indentation management

All HTML files are indented for clarity during editing.
On output after templating, they are all formatted properly by [AWG](awg.html), so there is no need to try to generate properly indented HTML within the templates (avoiding fiddly whitespace management with "-" in e.g. `{%- ... %}`).
For example, the indentation below is entirely to aid readability at the template stage (rather than final HTML).

```HTML
{% extends "../_page.html" %}

{% block breadcrumb %}
    {{ super() }}
    <span class="breadcrumb-sep">/</span>
    <a href="./">Building this website</a>
{% endblock breadcrumb %}

{% block title %} Content approach {% endblock title %}

{% block page %}
    {{ "_approach.md" | markdown }}
{% endblock page %}
```

To make editing easy with language specific editing/formatting/colourising modes, I avoid files containing a mixture of languages.
Hence there are separate files for each piece of markdown, no "frontmatter" TOML/YAML within markdown files, javascript is always included from `.js` files, etc.

## Choice of CSS approach

I decided not to use a CSS library but create custom CSS with lots of help from LLMs to generate the initial styles, provide design guidance, document the design system and specific details (e.g. workarounds for particular browsers), and maintain over time (e.g. remove unused styles). 
The primary motivation was to have full control over the design and to understand every line of styling even though I would not have been able to write it myself.

The result is a single `main.css` file that uses [CSS custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_cascading_variables/Using_CSS_custom_properties) for the entire design system: colours, typography, spacing, and light/dark mode via `prefers-color-scheme`. The dark mode support came at very little additional cost. Then by organising in [cascade layers](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Cascade_layers), I avoid run-time polution regardless of inheritance, and the CSS is structured in semantically named containers (analagous to using functions in code merely to name a collection of logically grouped statements).

I use a system font stack for typography (fast, zero-dependency, native-looking on every platform) and [Font Awesome](https://fontawesome.com) for icons (self-hosted to avoid rendering lag and SRI fragility).

## Maths

For any substantial maths I create PDFs using [Typst](https://typst.app), but for immediately visible maths in the browser I use the javascript library, [KaTeX](https://katex.org). Other libraries exist but Katex is well maintained, popular, and fast.

The Common Markdown parser used by [AWG](awg.html) includes the [dollarmath_plugin](https://mdit-py-plugins.readthedocs.io/en/latest/#mdit_py_plugins.dollarmath.dollarmath_plugin). It produces inline and block maths with the following HTML markup:

```HTML
<span class="math inline"> ...latex maths... </span>
<div class="math block"> ...latex maths... </div>
```

A small amount of javascript makes KaTeX render on the correct elements after the DOM has loaded:

```javascript
document.addEventListener("DOMContentLoaded", (event) => {
  for (var node of document.getElementsByClassName("math")) {
    katex.render(node.innerText, node, {
      displayMode: node.classList.contains("block"), // otherwise assume it is "inline"
      throwOnError: false,
    });
  }
});
```

I put this javascript in the file `/render-maths.js` and load it in the `<head>` tag of the base template along with the KaTeX library (both javascript and CSS) from the [jsDelivr CDN](https://cdn.jsdelivr.net):

```HTML
<head>
    ...
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.css" integrity="sha384-5TcZemv2l/9On385z///+d7MSYlvIEw9FuZTIdZ14vJLqWphw7e7ZPuOiCHJcFCP" crossorigin="anonymous">
    ...
    <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.js" integrity="sha384-cMkvdD8LoxVzGF/RPUKAcvmm49FQ0oxwDF3BGKtDXcEc+T1b2N+teh/OJfpU0jr6" crossorigin="anonymous"></script>
    ...
    <script defer src="/render-maths.js"></script>
    ...
</head>
```

The result is for markdown such as

```text
For example, inline maths looks like $(x+1)^2 - (x-1)^2 = 4x$, and block maths like

$$
\sum_{k=1}^n { k! \over (1+k)^2 }
$$
```

to be displayed as

> For example, inline maths looks like $(x+1)^2 - (x-1)^2 = 4x$, and block maths like
>
> $$ \sum_{k=1}^n { k! \over (1+k)^2 } $$

## Code

Highlighting code is easy with [highlight.js](https://highlightjs.org).
This will colour many different programming languages in any of a number of different themes, expecting HTML markup like

```HTML
<pre>
    <code class="language-python">
        ...python code...
    </code>
</pre>
```

The Common Markdown standard used by [AWG](awg.html) has [fenced code blocks](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) which produces tags with CSS classes exactly like this.

Hence the `<head>` section of the base template pulls in the highlight Javascript and chosen theme CSS (in this case, `gruvbox-light-hard`) from a CDN, and instructs the browser to render code once the page has loaded:

```HTML
<head>
    ...
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/styles/gruvbox-light-hard.min.css">
    ...
    <script defer src="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/highlight.min.js" crossorigin="anonymous"></script>
    ...
    <script defer src="/render-code.js"></script>
    ...
</head>
```

The Javascript in `/render-code.js` runs the highlighter after all the DOM content is present and correct.
A little dance is required to use trusted types.

The highlight colour theme was chosen to be close to my colour theme, but although close the background isn't a perfect match.
I fix this with some CSS in `/main.css` (using [CSS custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_cascading_variables/Using_CSS_custom_properties) to set the background to match the site's colour scheme), and also style with a fine border.


## Navigation breadcrumb

The navigation breadcrumb works by sub-templating, calling `{{ super() }}` to retain the navigation from above.
So the pattern is as follows (ignoring all styling).

```HTML
<!-- This is the base template: /_page.html -->
<nav class="navigation">
    {% block breadcrumb %}
    {% endblock breadcrumb %}
</nav>


<!-- Then in a subclass template in a sub-directory, e.g. /a/_foo.html -->
{% extends "../_page.html" %}

{% block breadcrumb %}
    {{ super() }}
    <a href="/">Home</a>
{% endblock breadcrumb%}


<!-- And then again, e.g. in /a/b/_bar.html -->
{% extends "../_foo.html" %}

{% block breadcrumb %}
    {{ super() }}
    <a href="../">Back to Recreational Maths</a>
{% endblock breadcrumb%}
```

## Manifest and favicons

The [Web Application Manifest](https://www.w3.org/TR/appmanifest/) is a `JSON` file containing metadata about a web application.
Although this site is not a web app as such, it improves user experience to use the manifest to document the location of all the favicons and theme colours.

Favicons appear as the icons in browser url bars, tabs, bookmark menus.
And also in the "add to home screen" feature of touch screen devices.

Adding favicons involves:

- Creating a set of favicons, ensuring the colours are coordinated with the colour theme of the website.
- Telling browsers where to find all the favicons, noting that some are expected in "standard" locations anyway.

I created a set of favicons using an online [favicon generator](https://favicon.io/favicon-generator/), using the same primary colour as configured in the site's CSS custom properties.
These are all copied into the root (`/`) directory of the site according to the file structure principles described above.

The manifest then points to these favicons, and is itself put in the root directory as `/manifest.json` (see [here](https://github.com/tcorbettclark/tcorbettclark.github.io/blob/master/content/manifest.json)).

Lastly, the base template (in `_base.html`) indicates the principal favicons and the location of the manifest:

```HTML
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="en" xml:lang="en">
    <head>
        ...
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link rel="manifest" href="/manifest.json">
        ...
    </head>
    ...
</html>
```

## Icons

I use [Font Awesome](https://fontawesome.com) for icons.
I found that loading them from Font Awesome produced rendering lag (the icons flickered as they appeared), and also suffered from fragile SRI settings.
Hence I host directly.
To keep things self-contained, the fonts and CSS are all in a top level `/fontawesome/` directory.

The `head` section in the `_base.html` template loads the CSS using:

```html
<link rel="stylesheet" type="text/css" href="/fontawesome/css/fontawesome.min.css" integrity="sha384-{{ '/fontawesome/css/fontawesome.min.css' | sha() }}">
<link rel="stylesheet" type="text/css" href="/fontawesome/css/brands.min.css" integrity="sha384-{{ '/fontawesome/css/brands.min.css' | sha() }}">
<link rel="stylesheet" type="text/css" href="/fontawesome/css/regular.min.css" integrity="sha384-{{ '/fontawesome/css/regular.min.css' | sha() }}">
<link rel="stylesheet" type="text/css" href="/fontawesome/css/solid.min.css" integrity="sha384-{{ '/fontawesome/css/solid.min.css' | sha() }}">
```

The main `fontawesome.min.css` fetches the required fonts from `/fontawesome/webfonts/`.

## Colour, styling, and light/dark mode

Colours are both technical and personal.
I found these useful to get started:

- [The HSB Colour System](https://www.learnui.design/blog/the-hsb-color-system-practicioners-primer.html)
- [Colour in UI Design](https://www.learnui.design/blog/color-in-ui-design-a-practical-framework.html)

Then the following helped me experiment with different palettes:

- [Canva colour wheel](https://www.canva.com/colors/color-wheel/)
- [Pixelied colour wheel](https://pixelied.com/colors/color-wheel)
- [ColorHunt](https://colorhunt.co)
- [Coolors.co](https://coolors.co)

One gotcha I encountered was that there are different variants/standards of RGB.

All colours and other design tokens are defined as [CSS custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_cascading_variables/Using_CSS_custom_properties) in `/main.css`.
This makes the design system easy to understand and modify, and the entire colour scheme is defined in one place:

```CSS

:root {
    --color-bg: #fafaf8;
    --color-text: #1a1a1a;
    --color-text-muted: #666;
    --color-accent: hsl(168, 40%, 28%);
    --color-accent-subtle: hsl(168, 25%, 93%);
    --color-border: #d8e0df;
    --color-code-bg: hsl(168, 12%, 96%);
    --color-link: hsl(168, 40%, 28%);
    --color-link-hover: hsl(168, 40%, 20%);

    --color-selection-bg: hsl(168, 35%, 85%);
    --color-selection-text: #1a1a1a;

    --font-body: "Literata", Georgia, "Times New Roman", serif;
    --font-mono: "Fira Code", "SF Mono", "Cascadia Code", ui-monospace, monospace;
    --font-size-base: 1.125rem;
    --font-size-h1: 1.8rem;
    --font-size-h2: 1.35rem;
    --font-size-h3: 1.15rem;
    --font-size-h4: 1.05rem;
    --font-size-h5: 1rem;
    --font-size-h6: 1rem;
    --line-height: 1.65;
    --max-width: 680px;

    --space-xs: 0.25rem;
    --space-sm: 0.5rem;
    --space-md: 1rem;
    --space-lg: 2rem;
    --space-xl: 3rem;
    --space-2xl: 5rem;

    --scroll-offset: 5rem;

    --border-radius: 8px;
}
```


Dark mode is handled entirely by the CSS `prefers-color-scheme` media query, which means the site respects the user's operating system preference automatically with no JavaScript required.

```CSS

@media (prefers-color-scheme: dark) {
    :root {
        --color-bg: #1a1a18;
        --color-text: #e0e0d8;
        --color-text-muted: #999;
        --color-accent: hsl(168, 40%, 45%);
        --color-accent-subtle: hsl(168, 20%, 18%);
        --color-border: #333;
        --color-code-bg: hsl(168, 8%, 14%);
        --color-link: hsl(168, 40%, 55%);
        --color-link-hover: hsl(168, 40%, 65%);

        --color-selection-bg: hsl(168, 30%, 30%);
        --color-selection-text: #e0e0d8;
    }
}
```

Lastly, remember to coordinate the colour choices across the CSS custom properties, the manifest, and the favicons.

## Draft / wip mode

Given the purpose of this website, many files are constantly being revised and refactored.
New content could be excluded from the build until completely ready, but a "softer and more organic" approach is to include it with a DRAFT watermark and delay linking to such pages or adding them to the sitemap until more ready.
Then such content can be viewed if you know it is there but is not readily discovered otherwise; and if seen then it is obvious that it is work-in-progress.

To control this watermark, the `/_page.html` template adds a CSS class if a `draft` variable is set:

```html
<div class="content {% if draft %}draft-watermark{% endif %}">
  {% block page %}{% endblock page %}
</div>
```

The corresponding CSS is:

```css
.draft-watermark {
  background-image: url("draft-watermark.svg");
}
```

and the corresponding `draft-watermark.svg` contains

```SVG
<svg xmlns="http://www.w3.org/2000/svg" version="1.1" height="170px" width="210px">
    <text transform="translate(0, 40) rotate(30)" fill="rgba(245,5,5,0.05)" font-size="60px">
        DRAFT
    </text>
</svg>
```

Hence to mark a page as in-draft/work-in-progress, set the `draft` variable at the top of the template as follows:

```HTML
{% set draft = true %}

{% extends "../_page.html" %}

...etc
```

## XML sitemap and the robots.txt file

To support search engine indexing and SEO, the `robots.txt` file and related sitemap file (in `sitemap.xml`) are used to hint to search engines what pages they should index.
See Google's descriptions of [robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/intro) and [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview).

For this site I just use the `robots.txt` file to point to the sitemap:

```
Sitemap: {{ SITEURL }}/sitemap.xml
```

(the `SITEURL` is set in a template data TOML file).

The `sitemap.xml` file will also be run though Jinja by [AWG](awg.html) because it has an `.xml` extension.
Hence it is a template:

```XML
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    {%- for p in SITEMAP_FILENAMES %}
    <url>
        <loc>{{ SITEURL }}{{ p }}</loc>
    </url>
    {%- endfor %}
</urlset>
```

(Unlike HTML, XML is not automatically tidied by AWG, hence the few "`{%-`" [whitespace control](https://jinja.palletsprojects.com/en/stable/templates/#whitespace-control) indicators to indent the output.)

The data is a plain list of paths in `_sitemap.toml`, which is merged into the template data like any other TOML file:

```toml
SITEMAP_FILENAMES = [
    "/",
    "/about.html",
    "/lt/",
]
```

There are no `changefreq` or `priority` elements: Google ignores both, and it only trusts `lastmod` when it is consistently accurate, so a list of bare URLs is the honest option.

The list is maintained by hand, which makes it the one thing here that can drift silently: a page can exist without being listed, and nothing complains.
`SITEMAP_EXCLUDED` in the same file names the pages which are published but deliberately not indexed (the 404 page, a scratch page, a redirect stub), so `tools/indexnow.py --check` can report a real omission without also reporting those.
Because AWG merges every `.toml` file in the content tree (and aborts if a key repeats), such a list could also move alongside the pages it describes, with a distinct name in each file.

## Telling search engines that pages changed

A sitemap lists URLs, but it says nothing about *when* one of them changed.
[IndexNow](https://www.indexnow.org/) fills that gap, for the engines which take part.

There is no account and no API key: the key is a file you publish.
Choose a string (32 hex characters, here), serve it as `<key>.txt` at the root with the key itself as the file's content, and the engines fetch it to check that you control the host.

```text
https://corbettclark.com/2a5166ff6de219dd89cb3326b50e178d.txt
```

Then a single POST says which URLs to look at:

```JSON
{
  "host": "corbettclark.com",
  "key": "2a5166ff6de219dd89cb3326b50e178d",
  "keyLocation": "https://corbettclark.com/2a5166ff6de219dd89cb3326b50e178d.txt",
  "urlList": [
    "https://corbettclark.com/lt/",
    "https://corbettclark.com/lt/epq/12b/"
  ]
}
```

`tools/indexnow.py` sends it.
With no arguments it works out what changed: it diffs `docs/` against the commit in `tools/indexnow-state.json`, then keeps only the paths the sitemap lists, so assets, deleted pages and the deliberately unlisted pages cannot be submitted.
Pass URLs to submit just those, or `--all` for the whole sitemap.
The shared endpoint `api.indexnow.org` fans the request out to Bing, Yandex, Seznam, and Naver.

After each attempt the script appends a line to `tools/indexnow-log.jsonl` (time, commit, status, URLs), records the commit in `tools/indexnow-state.json` when the submission was accepted, and commits both.
So the record of what was announced lives with the repository, and the next run has a marker to diff against.
`--mark` sets that marker without sending anything, which is what to use after announcing a batch by hand.

**Google does not take part in IndexNow**, so this is an addition rather than a replacement: the sitemap and [Search Console](https://search.google.com/search-console) remain how Google is told.

Three things I learned the hard way:

- Submit only the URLs which changed. Repeating the same list does not help, and eventually earns a `429`, which is why the script diffs rather than replays.
- Run it *after* the deploy. The engines check the key file over HTTPS, so a ping during publishing earns a `403`.
- Treat `202` as pending rather than done: the URL was accepted, but the key had not been validated yet.

One request carries at most 10,000 URLs, which is far more than this site has.
The key is public by design, and it proves control of the host only for as long as `<key>.txt` keeps serving it.

## Validation

Iterating with various (free) validation sites makes it easy to check for correctness, best practice, and learn about the web world.
For example:

- [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview)
- [W3 Validator](https://validator.w3.org/nu/)
- [MDN's Observatory tool](https://developer.mozilla.org/en-US/observatory)
- [ValidBot](https://www.validbot.com/)

Notable issues I could not address include:

1. The existence of trailing slashes on void elements such as `meta` and `link` tags. These cannot be fixed by hand because [AWG](awg.html) checks and formats all HTML with [HTML Tidy](https://html-tidy.org), produces such trailing slashes. The main concern (see [here](https://wet-boew.github.io/wet-boew-documentation/decision/15.html) and [here](https://github.com/validator/validator/wiki/Markup-»-Void-elements#trailing-slashes)) seems to be that because HTML5 is not XML, and since href arguments don't have to be quoted, there is an ambiguity if the href is the last attribute and the url contains a trailing slash. Compare:
   ```
   <link href=https://foo.bar.baz/>
   <link href="https://foo.bar.baz"/>
   <link href="https://foo.bar.baz/">
   ```
   This isn't a problem so long as href's are always quoted.
1. ...

## Security

Excellent references on web security can be found on [Google's web.dev](https://web.dev/explore/secure) and [Mozzila's MDN](https://developer.mozilla.org/en-US/docs/Web/Security).

To find security weaknesses and information about how to address them, I follow the findings from MDN's [Observatory tool](https://developer.mozilla.org/en-US/observatory).

### Content Security Policy (CSP)

A [Content Security Policy (CSP)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) instructs browsers to place restrictions on what loaded code can do.
This is to defend against cross-site-scripting (CSS) and clickjacking in which an attacker finds ways to inject malicious code.

A related concept is [SubResource Integrity (SRI)](https://developer.mozilla.org/en-US/docs/Web/Security/Subresource_Integrity), which makes browsers only accept resources when they match the hash contained in the `integrity` attribute.
This attribute is notably available on `<script>` and `<link rel="stylesheet">` tags.
So SRI helps to prevent security problems from source file tampering.

CSP is configured using the `Content-Security-Policy` HTTP Header.
Since this is a static site I use the `http-equiv` meta tag in every HTML file:

```HTML
<meta http-equiv="...name of HTTP Header..." content="...HTTP header contents...">
```

Unsurprisingly, only a subset of headers can be set this way. See [here](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/http-equiv).

My approach is:

- To deny everything by default and add specific permissions as needed.
- To always use SRI, including for local (or `'self'`) files. Note that [AWG](awg.html) provides a Jinja filter to make it easy to generate the hashes (such as sha384) from the source files.
- To check validity using tools such as [CSP Evaluator](https://csp-evaluator.withgoogle.com).

In annotated outline, the CSP is as follows:

```text
upgrade-insecure-requests;                   <-- Instruct browser to switch site HTTP urls to HTTPS
default-src 'none';                          <-- Default fallback is deny
form-action 'self';                          <-- Only allow form submission to self
trusted-types dompurify highlightjs-policy;  <-- See link below
require-trusted-types-for 'script';          <-- See link below
base-uri 'self';                             <-- Don't allow the base URL to change from self
img-src 'self';                              <-- Only allow images served up from self
manifest-src 'self';                         <-- Only allow manifest served up from self
script-src-elem
    'strict-dynamic'                         <-- Trusted scripts (i.e. javascript) are trusted to use other scripts
    'sha384-kri+HXDJ8qm2+...'                <-- Trust scripts with the following hashes
    ...etc
    ;
connect-src
    'self'                                   <-- Allow connections to self e.g. for websockets (used by hot reloader)
    ;
font-src
    'self'                                   <-- Allow fonts from self, e.g. Fontawesome.
    https://cdn.jsdelivr.net                 <-- Allow fonts (e.g. for Katex) from jsDelivr CDN
    ;
style-src
    'self'                                   <-- Allow loading of CSS files from self
    https://cdn.jsdelivr.net                 <-- Allow CSS files from jsDelivr CDN
    'sha384-vpayKGwduWhgY...'                <-- Permit CSS with following hashes (does not seem to do anything!)
    ...etc
    ;
```

(Links for [trusted-types](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/trusted-types) and [require-trusted-types-for](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/require-trusted-types-for).)

I would like to include `frame-ancestors 'none'` to prevent sites embedding this one, but it only works when in the HTTP header.

I discovered a few helpful things along the way:

- Safari does not read `style-src-elem`, but allows it to exist. Chrome does read it. Hence using `style-src`.
- The fallback from say `style-src-elem` to `style-src` to `default-src` does not mean keep trying until one passes, but use the most specific provided. If the most specific fails then the permission is denied.
- The `style-src` section does not do anything with hashes for link files. It neither checks the hashes or complains if present. This could be about CSP level 2 vs level 3. See also, [here](https://stackoverflow.com/questions/77338818/content-security-policy-hashes-for-files-dont-seem-to-work). I've kept the hashes in because I believe it should work like this, and doing so appears harmless.
- If script hashes are provided in `script-src` then SRI must also be used (i.e. the `integrity` attribute should exist and contain the hash).
- For both CSS and javascript, if the SRI is present (using the `integrity` attribute), then it is checked and must pass. Hence independently of CSP, SRI seems uniformly implemented.
- Test on different browsers, because (a) they may behave differently, and (b) when things don't work they give different diagnostic information (some more helpful than others).

In practice, using template data reduces maintenance overhead and helps document what is going on and where things are from.
For example:

```HTML
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="en" xml:lang="en">
    <head>
        ...
        <meta http-equiv="Content-Security-Policy" content="
            ...
            script-src-elem
                'strict-dynamic'
                '{{ KATEX_JS_SHA }}'
                '{{ HIGHLIGHT_JS_SHA }}'
                'sha384-{{ '/hot-reloader.js' | sha() }}'
                'sha384-{{ '/render-maths.js' | sha() }}'
                'sha384-{{ '/render-code.js' | sha() }}'
                ;
            ...
            style-src
                'self'
                https://cdn.jsdelivr.net
                '{{ KATEX_CSS_SHA }}'
                '{{ GRUVBOX_CSS_SHA }}'
                'sha384-{{ '/main.css' | sha() }}'
                'sha384-{{ '/fontawesome/css/fontawesome.min.css' | sha() }}'
                ;
        ">
        ...

        <link rel="stylesheet" type="text/css" href="{{ KATEX_CSS }}" integrity="{{ KATEX_CSS_SHA }}" crossorigin="anonymous">
        ...
        <script defer src="{{ KATEX_JS }}" integrity="{{ KATEX_JS_SHA }}" crossorigin="anonymous"></script>
        ...
        <script defer src="/hot-reloader.js" integrity="sha384-{{ '/hot-reloader.js' | sha() }}"></script>
        ...
    </head>
    ...
</html>
```

Note:

- The `crossorigin="anonymous"` attribute on the `<link>` and `<script>` tags is needed to make the browser send the appropriate CORS headers to fetch external resources without leaking user credentials - see [here](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/crossorigin).
- The `sha()` Jinja filter provided by AWG is used to statically compute hashes of local content. It is done in two places for each file: the CSP header and the SRI integrity attribute.
- Jinja variables help show meaning and aid re-use. They are kept in a TOML file, e.g. as follows:

```TOML
# Maths
KATEX_CSS = "https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.css"
KATEX_CSS_SHA = "sha384-5TcZemv2l/9On385z///+d7MSYlvIEw9FuZTIdZ14vJLqWphw7e7ZPuOiCHJcFCP"
KATEX_JS = "https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.js"
KATEX_JS_SHA = "sha384-cMkvdD8LoxVzGF/RPUKAcvmm49FQ0oxwDF3BGKtDXcEc+T1b2N+teh/OJfpU0jr6"

# Theme for highlight.js
HIGHLIGHT_JS = "https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/highlight.min.js"
HIGHLIGHT_JS_SHA = "sha384-F/bZzf7p3Joyp5psL90p/p89AZJsndkSoGwRpXcZhleCWhd8SnRuoYo4d0yirjJp"
GRUVBOX_CSS = "https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/styles/base16/gruvbox-light-hard.min.css"
GRUVBOX_CSS_SHA = "sha384-vpayKGwduWhgY00faoPtbmJwz8TjOLnnDuqvy+xWy2DWuIVxIt0dxj0mjrMVPxdd"
```

### Strict Transport Security (HSTS)

This site can use HTTPS throughout.
To help prevent manipulator-in-the-middle (MiTM) attacks, the [Strict-Transport-Security](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security) HTTP Header should be set.
I don't control the web server headers because I use GitHub pages (see more below).
Unfortunately, `Strict-Transport-Security` cannot be set in the HTML `meta http-equiv`.

But you can tell GitHub Pages to only serve HTTPS.

The `upgrade-insecure-requests` CSP directive can be set in the HTML, and is explained in the Content Security Section above.

**NB:** The presence of these security settings means that AWG must be run in HTTPS mode.

### Deny embedding

A clickjacking approach relies on embedding sites in other sites.
Ideally this would be prevented using CSP by setting the `frame-ancestors` and the `X-Frame-Options` header.
See [here](https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides/Clickjacking) for details.
But unfortunately neither can be done using `http-equiv` and I don't have control over the server HTTP Headers.

### Referrer policy

To stop leaking information about where outbound links are coming from (see [here](https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides/Referrer_policy)), I set an HTML meta tag as follows:

```HTML
...
<meta name="referrer" content="no-referrer">
...
```

### MIME types

To inform browsers not to load scripts and stylesheets unless the server indicates the correct MIME type, I would like to set the `X-Content-Type-Options` header to `nosniff` as explained [here](https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides/MIME_types) and [here](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Content-Type-Options).
Unfortunately this cannot be set in the `meta http-equiv` and I don't control the server, so I have to accept it as is.

## Deployment on GitHub pages

It is easy and convenient to host static content on [GitHub pages](https://pages.github.com).

One can either use files from a git branch, the root directory of the repository, or a directory called `docs/`.
It would be nice to be able to use a different directory name, but so be it.
I just use the `docs/` directory on the master branch.

A custom domain can be used by creating a `CNAME` file containing the full domain (in my case, `corbettclark.com`) and [Configuring DNS](./dns.html) correctly.

The default GitHub action detects code commits and deploys on their infrastructure, making the result visible within a couple of minutes (often faster).

As I'm the only person making changes, I mostly dispense with creating a branch and making a pull request to myself ([GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow)), but instead just make a number of meaningful commits locally. Then when ready to publish, I git push to GitHub.
In short, my workflow is:

- Start up [AWG](awg.html) with `./awg.py content/ docs/ --certfile localhost.pem --keyfile localhost-key.pem`
- Repeat until ready to publish:
  - Make changes and check in local browser without leaving my editor (because of hot reload).
  - Commit locally using git.
- Git push to GitHub.
- After a minute or so, check the changes have reached live ok.
