# antoniopelusi.github.io

Bilingual (EN/IT) personal site and CV, generated from a single JSON file by a dependency-free Node script. The generated HTML is committed.

## Commands

```
make build   # generate the pages
make run     # build and serve on http://localhost:8000
```

Requires Node 22 (`.nvmrc`); `make run` also needs Python 3.

## Structure

```
assets/data/site.json    all content and settings
tools/build.mjs          generator and validator
assets/                  css, js, icons, fonts
*.html                   generated pages (do not edit)
```

## Content

Everything lives in `assets/data/site.json`, in two parts:

- `config`: site settings, page breaks, contacts, UI labels and metadata.
- `sections`: an ordered list of sections, each with its records. The order in the file is the order on the page.

Text that differs between languages is written `{ "en": "...", "it": "..." }`; text that is the same is written once.

Every record has the same keys: `id`, `cv`, `date`, `icons`, `title`, `subtitle`, `detail`, `bullets` and `links`, with `null` when unused. `cv` sets whether the record appears on the CV; each link has its own `cv` flag that picks the one linked from the record title.

To add a record, copy an existing one into the right section and edit it. The build stops with an error if the data is inconsistent.

## Page breaks

The CV is made of fixed A4 pages: text never flows to the next page by itself, and a page that overflows disables printing. The only way to start a new page is to declare it in `config.pages.cv.pageBreaks`:

```json
"pages": {
  "cv": {"pageBreaks": ["projects.neurino", "skills"]}
}
```

Each entry starts a new page, before a section (`skills`) or before a single record (`projects.neurino`). A section split this way keeps its title on the first part only. With `[]` there is one page. The order of the entries does not matter, and the build stops if an entry is not on the CV.

## Using this as a template

After editing `site.json`, update what the build does not generate: favicons and `site.webmanifest`, `404.html`, `sitemap.xml`, `humans.txt`, `robots.txt` and the institution logos in `assets/icons/`. The repository must be named `<username>.github.io`, and `config.site.url` must match.
