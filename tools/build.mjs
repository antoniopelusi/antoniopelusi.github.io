import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_FILE = "assets/data/site.json";

const { config, sections: SECTIONS } = JSON.parse(
  fs.readFileSync(path.join(ROOT, DATA_FILE), "utf8"),
);
const { site, person, format, footer: FOOTER } = config;
const SECTION_IDS = SECTIONS.map((section) => section.id);

const LANGS = Object.keys(site.languages);
const HOST = new URL(site.url).host;

const fail = (message) => {
  throw new Error(`build: ${message}`);
};

if (LANGS.length !== 2) fail("the language selector supports exactly two languages");
if (!LANGS.includes(site.defaultLang)) fail(`defaultLang "${site.defaultLang}" is not in languages`);

if (!Array.isArray(site.indexLanguages)) fail("site.indexLanguages is missing");
const INDEXED = site.indexLanguages;
for (const code of INDEXED) {
  if (!LANGS.includes(code)) fail(`indexLanguages: "${code}" is not in languages`);
}
if (!INDEXED.includes(site.defaultLang)) fail("indexLanguages must include defaultLang");

const otherLang = (lang) => LANGS.find((code) => code !== lang);

const pageUrl = (page, lang) =>
  `${page === "cv" ? "/cv" : ""}${lang === site.defaultLang ? "/" : `/${lang}/`}`;

const PAGES = {
  site: {
    title: "{title}",
    viewport: "width=device-width, initial-scale=1",
    frames: false,
    footer: true,
    links: true,
    linkTitles: false,
    nav: true,
    scripts: ["seasons"],
    actions: [],
    untitled: ["summary"],
    icons: ["links", "sections", "articles", "footer"],
    contacts: [
      ["translate", "cv", "email", "linkedin", "scholar", "orcid", "github", "huggingface"],
    ],
  },
  cv: {
    title: "CV_{nameFile}_{lang}",
    viewport: "width=device-width",
    frames: true,
    footer: false,
    links: false,
    linkTitles: true,
    nav: false,
    actions: ["back", "translate", "outline", "print"],
    untitled: [],
    icons: ["links", "ui"],
    contacts: [
      ["email", "phone"],
      ["website", "github", "linkedin"],
      ["scholar", "orcid"],
    ],
  },
};

const fill = (template, vars) =>
  template.replace(/\{(\w+)\}/g, (_, key) => {
    if (!(key in vars)) fail(`unknown placeholder {${key}} in "${template}"`);
    return vars[key];
  });

const fileSafe = (value) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .replace(/[^\w]+/g, "_")
    .replace(/^_+|_+$/g, "");

const trimSlash = (value) => value.replace(/\/$/, "");

const escapeText = (value) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const escapeAttr = (value) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

const DATE_FORMAT = /^\d{4}-(0[1-9]|1[0-2])$/;
const LAYOUTS = ["text", "entries", "tags"];
const REQUIRED = {
  meta: ["headline", "description", "jobTitle"],
  ui: ["nav", "tools", "actions", "months", "footer"],
};
const ITEM_KEYS = ["id", "cv", "date", "icons", "title", "subtitle", "detail", "bullets", "links"];
const LINK_KEYS = ["type", "url", "cv", "text"];
const sameKeys = (object, keys) => JSON.stringify(Object.keys(object)) === JSON.stringify(keys);
const orEmpty = (value) => (value === null ? [] : value);

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// A value written once is shared by all languages; {en, it} gives one text per language.
const localize = (value, lang, where) => {
  if (Array.isArray(value)) return value.map((v, i) => localize(v, lang, `${where}[${i}]`));
  if (!isObject(value)) return value;
  if (Object.keys(value).some((key) => LANGS.includes(key))) {
    if (!sameKeys(value, LANGS)) fail(`${where}: must have exactly ${LANGS.join(", ")}`);
    if (typeof value[lang] !== "string" || value[lang] === "") fail(`${where}: empty text (${lang})`);
    return value[lang];
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, v]) => [key, localize(v, lang, `${where}.${key}`)]),
  );
};

const validate = () => {
  for (const [group, keys] of Object.entries(REQUIRED)) {
    for (const key of keys) {
      if (config[group]?.[key] === undefined) fail(`${DATA_FILE}: missing "config.${group}.${key}"`);
    }
  }
  if (!Array.isArray(config.title)) fail(`${DATA_FILE}: "config.title" must be an array of lines`);
  if (!Array.isArray(config.ui.months) || config.ui.months.length !== 12) {
    fail(`${DATA_FILE}: "config.ui.months" must have 12 months`);
  }
  if (!Array.isArray(SECTIONS)) fail(`${DATA_FILE}: "sections" must be an array`);
  if (new Set(SECTION_IDS).size !== SECTION_IDS.length) fail("duplicate section id");

  for (const section of SECTIONS) {
    const where = `sections.${section.id}`;
    if (!LAYOUTS.includes(section.layout)) fail(`${where}.layout is invalid`);
    if (section.title === undefined) fail(`${where}: missing title`);
    const bodyKey = section.layout === "text" ? "text" : "items";
    if (!sameKeys(section, ["id", "layout", "title", bodyKey])) {
      fail(`${where} must have keys id, layout, title, ${bodyKey}`);
    }
    if (!Array.isArray(section[bodyKey])) fail(`${where}.${bodyKey} must be an array`);
    if (section.layout === "text") continue;

    const ids = section.items.map((item) => item.id);
    if (new Set(ids).size !== ids.length) fail(`${where}: duplicate record id`);
    for (const item of section.items) {
      const at = `${where}.${item.id}`;
      if (!sameKeys(item, ITEM_KEYS)) fail(`${at} must have keys ${ITEM_KEYS.join(", ")}`);
      if (typeof item.cv !== "boolean") fail(`${at}: cv must be true or false`);
      for (const date of orEmpty(item.date)) {
        if (!DATE_FORMAT.test(date)) fail(`${at}: date "${date}" is invalid (YYYY-MM)`);
      }
      if (item.icons !== null && (item.subtitle === null || item.icons.length !== item.subtitle.length)) {
        fail(`${at}: subtitle must have one line per icon`);
      }
      for (const link of orEmpty(item.links)) {
        if (!sameKeys(link, LINK_KEYS)) fail(`${at}: each link must have ${LINK_KEYS.join(", ")}`);
        if (typeof link.cv !== "boolean") fail(`${at}: link "${link.type}": cv must be true or false`);
        if (link.cv && !link.url) fail(`${at}: link "${link.type}": cv link needs a url`);
      }
      if (orEmpty(item.links).filter((link) => link.cv).length > 1) {
        fail(`${at}: at most one link can have cv: true`);
      }
    }
  }

  // Each entry of pageBreaks starts a new page: a section id, or "section.record".
  const breaks = config.pages?.cv?.pageBreaks;
  if (!Array.isArray(breaks)) fail(`${DATA_FILE}: "config.pages.cv.pageBreaks" must be an array`);
  for (const entry of breaks) {
    const [key, id, ...rest] = String(entry).split(".");
    const section = SECTIONS.find((candidate) => candidate.id === key);
    const items = (section?.items ?? []).filter((item) => item.cv);
    const inCv = (section?.text?.length ?? 0) > 0 || items.length > 0;
    if (rest.length > 0 || !inCv || (id !== undefined && !items.some((item) => item.id === id))) {
      fail(`config.pages.cv.pageBreaks: "${entry}" is not a section or record of the CV`);
    }
  }
};

validate();

const resolveContacts = (lang, ui) => {
  const contacts = localize(config.contacts, lang, "config.contacts");
  const other = otherLang(lang);

  contacts.website = {
    ...contacts.website,
    url: `${site.url}${pageUrl("site", lang)}`,
    text: HOST,
  };
  contacts.cv = {
    ...contacts.cv,
    url: pageUrl("cv", lang),
    text: `${HOST}${trimSlash(pageUrl("cv", site.defaultLang))}`,
  };
  contacts.translate = {
    label: ui.actions.translate,
    url: pageUrl("site", other),
    text: `${HOST}${trimSlash(pageUrl("site", other))}`,
    hreflang: other,
  };
  return contacts;
};

const h = (tag, attrs = {}, ...children) => ({
  tag,
  attrs: Object.entries(attrs)
    .filter(([, value]) => value !== undefined && value !== null && value !== false)
    .map(([name, value]) => [name, value === true ? "" : String(value)]),
  children: children
    .flat(Infinity)
    .filter((child) => child !== undefined && child !== null && child !== false),
});

const toHTML = (node) => {
  if (typeof node === "string") return escapeText(node);
  const attrs = node.attrs.map(([name, value]) => ` ${name}="${escapeAttr(value)}"`).join("");
  if (node.tag === "img") return `<${node.tag}${attrs}>`;
  return `<${node.tag}${attrs}>${node.children.map(toHTML).join("")}</${node.tag}>`;
};

const icon = (ctx, dir, name, alt = "") =>
  name && ctx.cfg.icons.includes(dir)
    ? h("img", { src: `${site.assets}/icons/${ctx.page}/${dir}/${name}.svg`, alt })
    : null;

const link = (url, attrs, ...children) => {
  const external = /^https?:/.test(url);
  return h(
    "a",
    {
      href: url,
      target: external && "_blank",
      rel: external && "noopener noreferrer",
      ...attrs,
    },
    ...children,
  );
};

const separator = (value) => h("span", { "data-separator": "", "aria-hidden": "true" }, value);

const joinWith = (items, value) =>
  items.flatMap((item, i) => (i ? [separator(value), item] : [item]));

const ACTIONS = {
  back: (ctx) => ({ icon: "arrow-left", href: pageUrl("site", ctx.lang) }),
  outline: () => ({ tag: "button", icon: "outline", disabled: true, active: "false" }),
  print: () => ({ tag: "button", icon: "print", disabled: true }),
  translate: (ctx) => {
    const other = otherLang(ctx.lang);
    return {
      icon: "translate",
      href: pageUrl(ctx.page, other),
      hreflang: other,
      active: String(ctx.lang === LANGS[1]),
    };
  },
};

const renderAction = (ctx, action) => {
  const build = ACTIONS[action] ?? fail(`unknown action "${action}"`);
  const { tag = "a", icon: name, href, hreflang, active, disabled } = build(ctx);
  const label = ctx.data.ui.actions[action] ?? fail(`missing ui.actions.${action}`);
  return h(
    tag,
    {
      type: tag === "button" && "button",
      disabled,
      href,
      hreflang,
      "data-action": action,
      "data-active": active,
    },
    icon(ctx, "ui", name),
    h("span", { lang: action === "translate" ? hreflang : undefined }, label),
  );
};

const renderToolbar = (ctx) =>
  ctx.cfg.actions.length > 0 &&
  h(
    "nav",
    { "aria-label": ctx.data.ui.tools, "data-tools": true },
    ...ctx.cfg.actions.map((action) => renderAction(ctx, action)),
  );

const renderNav = (ctx) =>
  ctx.cfg.nav &&
  h(
    "nav",
    { "aria-label": ctx.data.ui.nav },
    ...shownSections(ctx).map((key, i) =>
      h(
        "a",
        { href: key === "summary" ? "#" : `#${key}`, "aria-current": i === 0 && "true" },
        ctx.data[key].title.toUpperCase(),
      ),
    ),
  );

const renderContact = (ctx, key) => {
  const entry = ctx.contacts[key] ?? fail(`contact "${key}" not defined (${ctx.page}/${ctx.lang})`);
  const { url, text: value, hreflang, label } = entry;
  if (!label) fail(`contact "${key}" has no label (${ctx.lang})`);
  if (!value) fail(`contact "${key}" has no text (${ctx.lang})`);
  return link(
    url,
    { "data-label": label, hreflang },
    icon(ctx, "links", key),
    h("span", {}, ` ${label}${format.labelSeparator}`, h("span", { "data-value": "" }, value)),
  );
};

const renderContacts = (ctx) =>
  h(
    "address",
    {},
    ...ctx.cfg.contacts.map((row) =>
      h("p", {}, ...joinWith(row.map((key) => renderContact(ctx, key)), format.separator)),
    ),
  );

const renderHeader = (ctx) =>
  h(
    "header",
    {},
    h("h1", {}, site.name),
    h("p", {}, ...ctx.data.title.flatMap((line, i) => [i > 0 && " ", h("span", {}, line)])),
    renderNav(ctx),
    renderContacts(ctx),
  );

const entityText = (name, bold) => {
  const [, main, secondary] = name.match(/^(.*?)(?:\s*\((.*)\))?$/s);
  return [bold ? h("strong", {}, main) : main, secondary && h("small", {}, ` (${secondary})`)];
};

const renderEntities = (ctx, subtitle, icons) => {
  const names = orEmpty(subtitle);
  return h(
    "span",
    { "data-entities": "" },
    ...names.map((name, i) =>
      h(
        "span",
        {},
        icon(ctx, "articles", icons[i]),
        h("span", {}, ...entityText(name, i === 0)),
        i < names.length - 1 && separator(format.listSeparator),
      ),
    ),
  );
};

const renderLink = (ctx, item, title) => {
  if (!item.text) fail(`link "${item.type}" has no text in "${title}" (${ctx.lang})`);
  return h(
    "li",
    {},
    link(
      item.url,
      { "data-type": item.type, "aria-label": item.url && title && `${item.text} - ${title}` },
      item.text,
    ),
  );
};

const renderBullet = (bullet) =>
  h("li", {}, h("span", { "data-bullet": "", "aria-hidden": "true" }, format.bullet), bullet);

const renderTags = ({ title, subtitle }) =>
  h(
    "article",
    { "data-skills": "" },
    h("h3", {}, title, separator(format.labelSeparator)),
    h(
      "p",
      {},
      ...joinWith(
        subtitle.map((tag) => h("span", {}, tag)),
        format.listSeparator,
      ),
    ),
  );

const renderEntry = (ctx, { title, url, date, subtitle, icons, detail, bullets, links }) => {
  const dates = orEmpty(date).map((value) => h("span", {}, value));
  const body = [
    ...(ctx.cfg.links ? orEmpty(links).map((item) => renderLink(ctx, item, title)) : []),
    ...orEmpty(bullets).map(renderBullet),
  ];

  return h(
    "article",
    {},
    (title || dates.length > 0) &&
      h(
        "div",
        {},
        title &&
          h(
            "h3",
            {},
            url && ctx.cfg.linkTitles ? link(url, {}, title) : title,
            dates.length > 0 && separator(format.separator),
          ),
        dates.length > 0 && h("time", {}, ...joinWith(dates, format.dateSeparator)),
      ),
    h(
      "p",
      {},
      renderEntities(ctx, subtitle, orEmpty(icons)),
      ...(detail ? [separator(format.separator), h("span", {}, detail)] : []),
    ),
    body.length > 0 && h("ul", {}, ...body),
  );
};

const renderArticle = (ctx, layout, item) =>
  layout === "tags" ? renderTags(item) : renderEntry(ctx, item);

const itemsOf = (ctx, key) => {
  const items = orEmpty(ctx.data[key].items);
  return ctx.page === "cv" ? items.filter((item) => item.cv) : items;
};

const isShown = (ctx, key) =>
  orEmpty(ctx.data[key].text).length > 0 || itemsOf(ctx, key).length > 0;

const shownSections = (ctx) => SECTION_IDS.filter((key) => isShown(ctx, key));

// Splits the sections into pages, one more for each break declared for this page.
const columnsOf = (ctx) => {
  const breaks = new Set(config.pages[ctx.page]?.pageBreaks);
  const columns = [[]];
  for (const key of shownSections(ctx)) {
    const items = itemsOf(ctx, key);
    // A break before the first record moves the section title too.
    if (breaks.has(key) || breaks.has(`${key}.${items[0]?.id}`)) columns.push([]);
    let part = { key, items: [], page: 0 };
    columns.at(-1).push(part);
    items.forEach((item, i) => {
      if (i > 0 && breaks.has(`${key}.${item.id}`)) {
        part = { key, items: [], page: part.page + 1 };
        columns.push([part]);
      }
      part.items.push(item);
    });
  }
  return columns.filter((column) => column.length > 0);
};

const renderSection = (ctx, { key, items, page }) => {
  const { title, layout, text } = ctx.data[key];
  // A split section keeps its title on its first page only.
  const heading = page === 0 && !ctx.cfg.untitled.includes(key);
  return h(
    "section",
    { id: page === 0 ? key : `${key}-${page}`, "aria-label": heading ? undefined : title },
    heading && h("h2", {}, icon(ctx, "sections", key), title),
    ...orEmpty(text).map((paragraph) => h("p", {}, paragraph)),
    ...items.map((item) => renderArticle(ctx, layout, item)),
  );
};

const renderFooter = (ctx) => {
  const text = ctx.data.ui.footer;
  return h(
    "footer",
    {},
    h(
      "p",
      {},
      text.builtWith,
      ...FOOTER.builtWith.flatMap((name, i, all) => [
        icon(ctx, "footer", name.toLowerCase(), name),
        i < all.length - 1 ? `${name},` : name,
      ]),
    ),
    h(
      "p",
      {},
      text.icons,
      ...FOOTER.iconCredits.map(([name, url], i, all) =>
        i < all.length - 1 ? h("span", {}, link(url, {}, name), ",") : link(url, {}, name),
      ),
    ),
    h("p", {}, text.typography, link(FOOTER.typography.url, {}, FOOTER.typography.name)),
    h("p", {}, text.source, link(site.repository, {}, FOOTER.sourceName)),
    h("p", {}, fill(text.copyright, { name: site.name })),
  );
};

const renderPage = (ctx) => {
  const { cfg } = ctx;
  const columns = columnsOf(ctx).map((parts) => parts.map((part) => renderSection(ctx, part)));

  const contents = columns.map((sections, i) =>
    h(
      "div",
      {},
      i === 0 && renderHeader(ctx),
      sections,
      cfg.footer && i === columns.length - 1 && renderFooter(ctx),
    ),
  );

  return h(
    "main",
    {},
    renderToolbar(ctx),
    cfg.frames ? contents.map((content) => h("div", {}, content)) : contents,
  );
};

const metaFor = (data, lang) => {
  const vars = { name: site.name, lang, ...data.meta };
  const title = fill(site.titleTemplate, vars);
  return {
    title,
    description: fill(site.descriptionTemplate, vars),
    vars: { ...vars, title, nameFile: fileSafe(site.name) },
  };
};

const personSchema = (ctx) => {
  const { data, contacts, lang } = ctx;

  const sameAs = person.sameAs.map((key) => {
    const url = (contacts[key] ?? fail(`person.sameAs: contact "${key}" not defined`)).url;
    if (!/^https?:/.test(url)) fail(`person.sameAs: "${key}" does not have an absolute URL`);
    return url;
  });

  const skill = data.skills.items.find((item) => item.id === person.knowsAboutSkill);
  if (!skill) {
    fail(`skills has no record "${person.knowsAboutSkill}" (person.knowsAboutSkill)`);
  }

  const university = (entry) => ({ "@type": "CollegeOrUniversity", ...entry });

  return {
    "@type": "Person",
    "@id": `${site.url}/#person`,
    name: site.name,
    url: `${site.url}${pageUrl("site", lang)}`,
    jobTitle: data.meta.jobTitle,
    affiliation: university(person.affiliation),
    alumniOf: person.alumniOf.map(university),
    knowsAbout: skill.subtitle,
    sameAs,
  };
};

const jsonLd = (ctx, canonical, title, indent) => {
  const personNode = personSchema(ctx);
  const graph =
    ctx.page === "cv"
      ? {
          "@type": "ProfilePage",
          url: canonical,
          name: title,
          inLanguage: ctx.lang,
          mainEntity: personNode,
        }
      : personNode;
  const json = JSON.stringify({ "@context": "https://schema.org", ...graph }, null, 2).replaceAll(
    "<",
    "\\u003c",
  );
  const body = json
    .split("\n")
    .map((line) => `${indent}${line}`)
    .join("\n");
  return `<script type="application/ld+json">\n${body}\n${indent}</script>`;
};

const INDENT = "        ";

const renderDocument = (ctx, main) => {
  const { page, lang, cfg } = ctx;
  const meta = metaFor(ctx.data, lang);
  const canonical = `${site.url}${pageUrl(page, lang)}`;
  const pageTitle = fill(cfg.title, meta.vars);
  const favicon = `${site.assets}/icons/favicon`;

  const alternates =
    INDEXED.length > 1
      ? [
          ...INDEXED.map((code) => [code, pageUrl(page, code)]),
          ["x-default", pageUrl(page, site.defaultLang)],
        ]
          .map(
            ([code, url]) =>
              `\n${INDENT}<link rel="alternate" hreflang="${code}" href="${site.url}${url}" />`,
          )
          .join("")
      : "";

  const robots = INDEXED.includes(lang) ? "" : `\n${INDENT}<meta name="robots" content="noindex" />`;

  const ogLocales = [
    `<meta property="og:locale" content="${site.languages[lang]}" />`,
    ...LANGS.filter((code) => code !== lang).map(
      (code) => `<meta property="og:locale:alternate" content="${site.languages[code]}" />`,
    ),
  ].join(`\n${INDENT}`);

  const fonts = site.fonts
    .map(
      (file) => `<link
            rel="preload"
            href="${site.assets}/fonts/${file}"
            as="font"
            type="font/woff2"
            crossorigin
        />`,
    )
    .join(`\n${INDENT}`);

  const schema = `\n${INDENT}${jsonLd(ctx, canonical, meta.title, INDENT)}\n`;

  return `<!doctype html>
<html lang="${lang}">
    <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="${cfg.viewport}" />

        <title>${escapeText(pageTitle)}</title>

        <meta
            name="description"
            content="${escapeAttr(meta.description)}"
        />
        <meta name="author" content="${escapeAttr(site.name)}" />${robots}

        <link
            rel="icon"
            type="image/png"
            href="${favicon}/favicon-96x96.png"
            sizes="96x96"
        />
        <link
            rel="icon"
            type="image/svg+xml"
            href="${favicon}/favicon.svg"
        />
        <link rel="shortcut icon" href="${favicon}/favicon.ico" />
        <link
            rel="apple-touch-icon"
            sizes="180x180"
            href="${favicon}/apple-touch-icon.png"
        />
        <link rel="manifest" href="${favicon}/site.webmanifest" />
        <meta
            name="apple-mobile-web-app-title"
            content="${escapeAttr(site.appTitle)}"
        />

        <link rel="canonical" href="${canonical}" />${alternates}

        <meta
            property="og:title"
            content="${escapeAttr(meta.title)}"
        />
        <meta
            property="og:description"
            content="${escapeAttr(meta.description)}"
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="${canonical}" />
        ${ogLocales}

        <meta
            name="google-site-verification"
            content="${escapeAttr(site.verification)}"
        />
${schema}
        ${fonts}

        <link rel="stylesheet" href="${site.assets}/css/base.css" />
        <link rel="stylesheet" href="${site.assets}/css/${page}.css" />

        <script src="${site.assets}/js/${page}.js" defer></script>${(cfg.scripts ?? [])
            .map((name) => `\n${INDENT}<script src="${site.assets}/js/${name}.js" defer></script>`)
            .join("")}
    </head>
    <body>
        ${toHTML(main)}
    </body>
</html>
`;
};

const formatDate = (months, date) => {
  const [year, month] = date.split("-");
  return `${months[Number(month) - 1]} ${year}`;
};

const compose = (lang) => {
  const { meta, title, ui } = localize({ meta: config.meta, title: config.title, ui: config.ui }, lang, "config");
  const data = { meta, title, ui };
  for (const section of SECTIONS) {
    const sec = localize(section, lang, `sections.${section.id}`);
    data[section.id] = {
      title: sec.title,
      layout: sec.layout,
      text: sec.text ?? null,
      items:
        sec.items?.map((item) => {
          const titleLink = orEmpty(item.links).find((link) => link.cv);
          return {
            ...item,
            url: titleLink?.url ?? null,
            date: item.date === null ? null : item.date.map((value) => formatDate(ui.months, value)),
          };
        }) ?? null,
    };
  }
  return data;
};

const dataByLang = Object.fromEntries(LANGS.map((lang) => [lang, compose(lang)]));

for (const [page, cfg] of Object.entries(PAGES)) {
  for (const lang of LANGS) {
    const url = pageUrl(page, lang);
    const data = dataByLang[lang];
    const ctx = { page, lang, cfg, data, contacts: resolveContacts(lang, data.ui) };

    const file = `${url.replace(/^\//, "")}index.html`;
    const target = path.join(ROOT, ...file.split("/"));

    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, renderDocument(ctx, renderPage(ctx)), "utf8");
    console.log(`built ${file}`);
  }
}
