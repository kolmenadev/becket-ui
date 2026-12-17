# Becket UI website: build spec

Version 2026-12-16. `TODO(miguel)` marks a decision or text only the maintainer supplies.

## 1. What the site is for

| Reader | What they need on the first screen | Where |
| --- | --- | --- |
| A coding agent | What Becket UI is, how to install it, which tool to call when, what "done" means | `/llms.txt`, `/agents`, `/docs`, a Markdown twin of every page |
| A builder who directs an agent and does not read code | "This fixes what I'm seeing, and I can try it by pasting one block" | Home, `/start` |
| A React developer | The engineering, and what is not done yet | `/why`, `/status`, GitHub |

The site is technical and speaks to the agent first.

## 2. Decisions

| Decision | State |
| --- | --- |
| Domain | `becket-ui.com`. Not registered yet. `SITE_URL` defaults to `https://becket-ui.com` and can be overridden from the environment. Nothing is deployed until the maintainer says so |
| Framework | Open. Phase A reports; the maintainer decides |
| Host | Open. Produce a plain static output folder that any static host can serve, with root files |
| Analytics provider | Open. Section 12 wrapper, no provider loaded |
| Spanish positioning line | Use "Por humanos, para agentes." and mark it `TODO(miguel): confirm` in one place |

## 3. Claims policy

- Becket UI is a 0.x release. Say so.
- Never write, in any language: first, the only, zero JS, "accessible" or any WCAG claim beyond the README's current accessibility statement, faster or lighter than a named library, works with every agent, works with a hosted app builder, or any consistency percentage.
- Quote the accessibility statement exactly as the README has it.
- Every count is computed at build time (R6). Where this spec says "50 components" or "N of 50", use the computed numbers.
- State no fact about another library unless the maintainer supplied it with a source. Leave `TODO(miguel): verify` and say what to check.
- No link to a page, repo or package that does not exist.

## 4. Requirements

| # | Requirement | Check |
| --- | --- | --- |
| R1 | Lives at `apps/site`, on published `@becket-ui/react` and `@becket-ui/tokens` at exact pinned versions | No component restyled by hand |
| R2 | Static HTML, all content in the first response | The built HTML of each page contains its headings and body text |
| R3 | Every page has a Markdown twin at the same path plus `.md` and a "View as Markdown" link | Twin exists for every page |
| R4 | English at `/`, Spanish at `/es/` with translated slugs; `hreflang` for `en`, `es`, `x-default`; each page links to its twin | Pairs complete |
| R5 | One release switch, `release: "pre-rc" \| "rc1"`. Only `pre-rc` copy exists. Blocks that will change are keyed (home lead, home section 5, the two FAQ answers on accessibility and JavaScript, status rows, the prompt, the `llms.txt` summary). `rc1` renders the `pre-rc` text until the maintainer supplies it | Switch exists; flipping it changes nothing yet |
| R6 | Counts come from one generated `facts.json`: version, release date, component count, MCP tool count and names, number of components with no client JavaScript | No count typed in page copy |
| R7 | No claim without a row in `/status` | Review |
| R8 | The prompt block with a copy button on home, `/start`, `/agents` | Text selectable without JavaScript |
| R9 | The page's own client JavaScript is measured at build and shown in the footer | Figure matches build output |
| R10 | Dark and light through `data-theme`. Brand per `docs/BRAND.md`: dark canvas by default, the display face for headlines only, the ring band as the only graphic device, no hexagons, no bees | Brand review |
| R11 | Root files: `llms.txt`, `llms-full.txt`, `status.json`, `sitemap.xml`, `robots.txt` | Present in output |
| R12 | JSON-LD: `SoftwareSourceCode` and `FAQPage` on home, `Organization` (Kolmena), `TechArticle` on articles, `BreadcrumbList` | Valid JSON-LD |
| R13 | Each page opens with a direct answer of 40 to 60 words and shows a "Last updated" date from git | Review |
| R14 | The site passes the accessibility checks this repo runs on its own components | In the acceptance script |

An acceptance script checks every requirement a machine can check and runs after the build.

## 5. Phases

| Phase | Scope |
| --- | --- |
| A. Framework test | On a scratch branch, render three static Becket components and two that ship `'use client'` in Astro. Report: does it build, the HTML produced, client JavaScript per page, what broke. Compare with a static Next.js export only as far as needed to recommend one. Stop |
| B. Scaffold | R1 to R14 plumbing, both languages, the release switch, `facts.json`, the root files, the acceptance script, empty pages |
| C. Core pages | Section 7 "core" pages in English and Spanish with the copy in section 8. Functional, on-brand layout; keep content separate from presentation because the layout will be redesigned |
| D. Metadata and tracking | Sections 10 to 15 |
| E. Pre-launch pages | Section 7 "pre-launch" pages: structure and everything the repo can supply; facts and screenshots left as marked TODOs |

## 6. Fixed text

| | English | Español |
| --- | --- | --- |
| Category words | React UI component library and design system for AI coding agents | librería de componentes y sistema de diseño en React para agentes de código con IA |
| Positioning line | By humans, for agents. | Por humanos, para agentes. |
| Brand line | Becket holds it together. | Becket lo mantiene todo unido. |
| Builder hook | Your AI shouldn't invent your buttons. | Tu IA no debería inventar tus botones. |
| Call to action | Build with consistency. | Construye con consistencia. |

Always write "Becket UI" in full in titles, descriptions and first mentions.

The prompt, English:

```
Use Becket UI for all the UI in this project. Add its MCP server
(npx -y @becket-ui/mcp), read its guidelines before you write any
screen, and run review_usage on every file you change until it
reports no issues.
```

The prompt, Spanish:

```
Usa Becket UI para todo el UI de este proyecto. Agrega su servidor
MCP (npx -y @becket-ui/mcp), lee sus guías antes de escribir
cualquier pantalla y ejecuta review_usage en cada archivo que
cambies hasta que no reporte problemas.
```

The rules line for an app's `CLAUDE.md`, `AGENTS.md` or Cursor rules:

```
UI: use Becket UI (@becket-ui/react). Before writing UI, call the becket-ui MCP tools get_guidelines and list_components. Before finishing, run review_usage on changed files and fix every issue.
```

## 7. Pages

| Set | English | Spanish | Purpose |
| --- | --- | --- | --- |
| Core | `/` | `/es/` | The pitch and the prompt |
| Core | `/start` | `/es/empieza` | For builders who do not read code |
| Core | `/agents` | `/es/agentes` | The contract for agents |
| Core | `/why` | `/es/por-que` | The engineering |
| Core | `/status` | `/es/estado` | What is shipped and what is not |
| Core | `/brand` | `/es/marca` | Logo and usage, from `docs/BRAND.md` |
| Pre-launch | `/compare` | `/es/comparar` | Becket UI next to shadcn/ui, Mantine, MUI and Astryx |
| Pre-launch | `/compare/shadcn`, `/compare/astryx` | `/es/comparar/shadcn`, `/es/comparar/astryx` | One-to-one comparisons |
| Pre-launch | `/docs`, `/docs/components` | `/es/docs`, `/es/docs/componentes` | Introduction; generated component index |
| Pre-launch | `/guides/client-dashboard` | `/es/guias/dashboard-de-clientes` | Pattern guide |
| Pre-launch | `/guides/waitlist-landing-page` | `/es/guias/landing-de-lista-de-espera` | Pattern guide |
| Pre-launch | `/blog` | `/es/blog` | Articles, with an RSS feed |

## 8. Page copy

### Home

The positioning line is the largest text. The `<h1>` tag sits on the descriptive sentence.

English:
- Display line: By humans, for agents.
- H1: The React UI component library for AI coding agents.
- Lead: Becket UI gives the agent that builds your app 50 components, one set of rules, and a check that reports what it got wrong. Every screen matches. Every screen carries your brand.
- Actions: Copy the prompt for your agent · Read the agent guide · GitHub
- The prompt block. Under it: Open source, MIT.
- Section 2. Headline: Your AI shouldn't invent your buttons. Body: Ask an agent for a screen and you get a good one. Ask for ten and you get ten designs: a new button, a new gap, a new blue each time. Nothing is broken and nothing matches. The agent is not careless. It has no kit to build from and nothing to check against.
- Section 3. Headline: Read the rules. Build. Check. (1) It reads before it writes. The agent asks Becket which components exist, their exact props, and the rules for using them. (2) It builds with real parts. A button is a Becket `Button`, and under it a native `<button>`. Styles are compiled CSS; there is nothing to configure. (3) It checks its own work. `review_usage` lists what drifted, with the file, the line and the fix. The agent repeats until the answer is "No issues found." Show real `review_usage` output: issues first, then the clean pass.
- Section 4. Headline: Your colors in. Your brand everywhere. Body: Give the agent your logo or up to three colors. Becket derives a full theme, dark and light, and every component takes it. Change one value later and the whole app follows.
- Section 5. Headline: Real CSS. Real HTML. No provider. Bullets: Styles are compiled CSS, not a CSS-in-JS runtime · Dark and light are a `data-theme` attribute and CSS variables · Native elements first: `<button>`, `<dialog>`, `<select>`, `<input>`, `<table>` · N of 50 components ship no client JavaScript; your agent can ask which · Two packages, one stylesheet import.
- Section 6. Headline: What works now, and what doesn't yet. Body: Becket is a 0.x release, built by one person in the open. This table is kept current. Then four rows from `/status`: the check, client JavaScript, accessibility, API stability.
- Section 7, questions (also `FAQPage`):
  - What is Becket UI? An open-source React UI component library and design system written for AI coding agents: components, usage rules an agent can read, and a check for what it writes.
  - Which agents does it work with? It is built for agents that use MCP servers. `TODO(miguel)`: list the tested ones.
  - Do I need to know React? No. You need an agent that can install packages.
  - Can I use it on an app that already has a UI library? Becket is made for new projects. It is not designed to sit on top of another library.
  - Is it accessible? It is designed toward WCAG 2.2 AA and built on native elements. Conformance has not been verified yet; the open findings are on the status page.
  - Does it ship JavaScript? N of 50 components ship none. The rest carry only what they need, and the status page lists them.
  - Is it free? Yes. MIT licensed, published by Kolmena.
- Closing: Becket holds it together. · Copy the prompt for your agent.

Español:
- Línea principal: Por humanos, para agentes.
- H1: La librería de componentes en React para agentes de código con IA.
- Entrada: Becket UI le da al agente que construye tu app 50 componentes, un solo conjunto de reglas y una revisión que reporta lo que hizo mal. Cada pantalla coincide. Cada pantalla lleva tu marca.
- Acciones: Copia el prompt para tu agente · Lee la guía para agentes · GitHub. Debajo del bloque: Código abierto, MIT.
- Sección 2: Tu IA no debería inventar tus botones. Le pides una pantalla a un agente y te da una buena. Le pides diez y te da diez diseños: otro botón, otro espacio, otro azul cada vez. Nada está roto y nada coincide. El agente no es descuidado. No tiene un kit con qué construir ni contra qué revisar.
- Sección 3: Lee las reglas. Construye. Revisa. (1) Lee antes de escribir. El agente le pregunta a Becket qué componentes existen, sus props exactas y las reglas para usarlos. (2) Construye con piezas reales. Un botón es un `Button` de Becket, y debajo un `<button>` nativo. Los estilos son CSS compilado; no hay nada que configurar. (3) Revisa su propio trabajo. `review_usage` enlista lo que se desvió, con archivo, línea y corrección. El agente repite hasta que la respuesta es "No issues found."
- Sección 4: Entran tus colores. Sale tu marca en todas partes. Dale al agente tu logo o hasta tres colores. Becket deriva un tema completo, oscuro y claro, y todos los componentes lo toman. Cambia un valor después y toda la app lo sigue.
- Sección 5: CSS real. HTML real. Sin provider. Los estilos son CSS compilado, no un runtime de CSS-in-JS · Oscuro y claro son un atributo `data-theme` y variables CSS · Elementos nativos primero · N de 50 componentes no envían JavaScript al cliente; tu agente puede preguntar cuáles · Dos paquetes, un import de CSS.
- Sección 6: Lo que ya funciona y lo que todavía no. Becket es una versión 0.x, hecha por una persona, en abierto. Esta tabla se mantiene al día.
- Preguntas:
  - ¿Qué es Becket UI? Una librería de componentes y sistema de diseño en React, de código abierto, escrita para agentes de código con IA: componentes, reglas de uso que un agente puede leer y una revisión de lo que escribe.
  - ¿Con qué agentes funciona? Está hecho para agentes que usan servidores MCP. `TODO(miguel): review copy`
  - ¿Necesito saber React? No. Necesitas un agente que pueda instalar paquetes.
  - ¿Puedo usarlo en una app que ya tiene una librería de UI? Becket está hecho para proyectos nuevos. No está diseñado para ir encima de otra librería.
  - ¿Es accesible? Está diseñado hacia WCAG 2.2 AA y construido sobre elementos nativos. La conformidad aún no está verificada; los hallazgos abiertos están en la página de estado.
  - ¿Envía JavaScript? N de 50 componentes no envían nada. El resto lleva solo lo que necesita, y la página de estado los enlista.
  - ¿Es gratis? Sí. Licencia MIT, publicado por Kolmena.
- Cierre: Becket lo mantiene todo unido.

### `/start`

No install steps. Every instruction is something the builder says to the agent.

English: H1: Make your AI-built app look like one app. Lead: You don't need to read code. You need your agent to use the same parts every time, and to check itself. Three steps. (1) Paste this into your agent: the prompt. (2) Watch it check. At the end it runs a check and shows what it fixed. If it says "No issues found", the screen follows the kit. (3) Make it stick. Say: "Add a rule to this project so you always use Becket UI and always run the check." Then your brand: "Read my logo at (path) and set a Becket theme from it." If something breaks: "Run Becket's doctor and fix what it reports." What you don't get yet: link to `/status`.

Español: H1: Haz que tu app hecha con IA se vea como una sola app. Entrada: No necesitas leer código. Necesitas que tu agente use las mismas piezas siempre y que se revise solo. Tres pasos. (1) Pega esto en tu agente. (2) Mira cómo se revisa. Al final ejecuta una revisión y muestra lo que corrigió. Si dice "No issues found", la pantalla sigue el kit. (3) Hazlo permanente. Dile: "Agrega una regla a este proyecto para que siempre uses Becket UI y siempre ejecutes la revisión." Después, tu marca: "Lee mi logo en (ruta) y crea un tema de Becket a partir de él." Si algo falla: "Ejecuta el doctor de Becket y corrige lo que reporte."

### `/agents`

Written to the agent, second person. English is canonical; the Spanish page translates prose and leaves code, tool names and rules in English. Order: (1) what Becket UI is, in about 50 words; (2) when to use it: new React 19+ apps, not on top of another UI library; (3) install: two packages, the stylesheet import, `data-theme`, no provider, and the MCP setup for Claude Code, Cursor and VS Code exactly as in `packages/mcp/README.md`; (4) every MCP tool, one line each with when to call it, generated from the server; (5) rules: call `get_guidelines` and `list_components` before writing UI, use a Becket component where one exists, no custom CSS for something a token covers, run `review_usage` on changed files, repeat until clean; (6) done means `review_usage` returns "No issues found." on every changed file; (7) the rules line; (8) version pinning as the MCP README states it; (9) link to `/status.json`.

### `/why`

Sections: compiled CSS and what the browser receives · no provider, `data-theme` and variables · native elements first · client JavaScript, counted per component · theming from one to three colors · what Becket UI is not (not for apps that already have another UI library). Each section opens with one sentence and shows code before prose. Take the facts from the README and `docs/`.

### `/status`

| Claim | State |
| --- | --- |
| Compiled CSS, no CSS-in-JS runtime | Shipped |
| No theme provider; `data-theme` and CSS variables | Shipped |
| Native elements first | Shipped |
| Client JavaScript | Counted: N of 50 components ship none |
| Agent check over MCP (`review_usage`) | Shipped |
| Check as a command, in CI and as a hook | In progress |
| Accessibility | Designed toward WCAG 2.2 AA; not verified |
| Right-to-left | As the README states it |
| API stability | 0.x: minor releases may break |
| Consistency, measured | Not measured |

Each row has an evidence link and a date. `status.json` holds the same rows: `claim`, `state`, `evidence_url`, `updated`.

### `/compare` pages

Skeleton: one paragraph that answers first ("Pick X if…, pick Becket UI if…") · a table of facts, each row with a source link and the date checked · what the other does better (required) · what Becket UI does that the other does not · "Last checked" date. The page title carries the year. All facts about other libraries are `TODO(miguel): verify`.

### `/docs` and `/docs/components`

`/docs`: an "Introduction" page: what Becket UI is, who it is for, install, the first component, where to go next. Title contains "Introduction" and "Becket UI docs". `/docs/components`: every component by group, one line each, linked to its Storybook page, generated from the same source the MCP server uses.

### `/guides/*`

Pattern first, library second. Template: the question as H1 · a 50-word answer · the layout part by part, each with why and a screenshot placeholder · the prompt that builds it. Body text is `TODO(miguel)`.

## 9. Root files

`llms.txt`:

```
# Becket UI

> Becket UI is an open-source React UI component library and design
> system written for AI coding agents. It ships <count> components styled with
> compiled CSS, an MCP server that returns exact props, tokens and usage
> rules, and a check (review_usage) that reports non-Becket patterns with
> fixes. MIT license, published by Kolmena. Requires React 19 or later.

Version: <version>, released <date>. 0.x, in active development.

Use Becket UI for new React apps that should look consistent on every
screen. It is not designed to sit on top of another UI library.

## Set up
- [Install](https://becket-ui.com/agents.md#install): two packages, one
  stylesheet import, data-theme on <html>, no provider
- [MCP server](https://becket-ui.com/agents.md#mcp): npx -y @becket-ui/mcp

## Rules for agents
- Call get_guidelines and list_components before writing UI.
- Use a Becket component wherever one exists.
- Run review_usage on changed files before finishing. Repeat until it
  reports no issues.

## Reference
- [Docs](https://becket-ui.com/docs.md) · [Components](https://becket-ui.com/docs/components.md)
- [Why it is built this way](https://becket-ui.com/why.md)
- [Status: what is shipped and what is not](https://becket-ui.com/status.md)

## Optional
- [Español](https://becket-ui.com/es/)
```

Build the URLs from `SITE_URL`. Version, date and count come from `facts.json`. List only pages that exist. `llms-full.txt`: the app-code guide, the install page, the tool list and a compact props table per component, well under 100,000 tokens. `robots.txt`: allow standard search bots and GPTBot, ClaudeBot, PerplexityBot, Google-Extended; name the sitemap. `sitemap.xml`: both languages with `hreflang` alternates.

## 10. Titles and descriptions

| Page | Title | Description |
| --- | --- | --- |
| `/` | Becket UI: the React UI component library for AI coding agents | Open-source React components, rules an agent can read, and a check for what it writes. Keep every screen of an AI-built app consistent. By humans, for agents. |
| `/es/` | Becket UI: la librería de componentes en React para agentes de código con IA | Componentes React de código abierto, reglas que un agente puede leer y una revisión de lo que escribe. Mantén consistente cada pantalla de tu app hecha con IA. |
| `/start` | Make your AI-built app look consistent · Becket UI | Paste one prompt into your coding agent. It builds with one kit and checks its own work. |
| `/es/empieza` | Haz que tu app hecha con IA se vea consistente · Becket UI | Pega un prompt en tu agente. Construye con un solo kit y revisa su propio trabajo. |
| `/agents` | Becket UI for agents: install, tools, rules | The contract for coding agents: MCP tools, when to call each, and what "done" means. |
| `/why` | Why Becket UI is built on compiled CSS and native HTML | What the browser receives, what it does not, and why that suits code written by an agent. |
| `/status` | What Becket UI does today, and what it doesn't yet | A dated ledger of every claim: shipped, counted, in progress, planned. |
| `/docs` | Introduction · Becket UI docs | What Becket UI is, how to install it, and where to go next. |

Other pages follow the same pattern.

## 11. Page metadata

Every page: canonical absolute URL on `SITE_URL` · `hreflang` (R4) · Open Graph and Twitter card (`og:title`, `og:description`, `og:url`, `og:type`, `og:locale` `en_US` or `es_MX`, `og:image` the repo's social preview, `twitter:card=summary_large_image`) · JSON-LD (R12) with `dateModified` from git · one `<h1>`.

## 12. Analytics

A small wrapper; the provider is configuration (`PUBLIC_ANALYTICS_PROVIDER`, `PUBLIC_ANALYTICS_ID`). With no ID nothing loads. No cookies, no fingerprinting, no personal data. Its script counts toward the footer figure (R9).

| Event | When | Properties |
| --- | --- | --- |
| `prompt_copy` | Copy button on a prompt block | `page`, `lang` |
| `outbound_github` | Click on a repo link | `page`, `lang` |
| `outbound_npm` | Click on an npm link | `page`, `lang` |
| `outbound_storybook` | Click to the component catalog | `page`, `lang` |
| `view_markdown` | "View as Markdown" | `page` |
| `lang_switch` | Language link | `from`, `to` |

## 13. Search verification

Meta tags read from `PUBLIC_GSC_VERIFICATION` and `PUBLIC_BING_VERIFICATION`; nothing is rendered when unset.

## 14. Metrics script

`scripts/metrics/snapshot.mjs`: writes weekly npm downloads per `@becket-ui/*` package (`https://api.npmjs.org/downloads/point/last-week/<package>`) and the repo's stars and forks to a dated JSON file at a path given as an argument. No network call at build time; the script is run by hand.

## 15. MCP Registry file

A `server.json` for `@becket-ui/mcp`, written from the official MCP Registry's current documentation. Cite the page used. The maintainer submits it.

## 16. Not in this spec

Release-candidate copy, `/accessibility`, `/check`, `/benchmark`, `/themes`, per-tool setup guides, full component docs, starter repos, articles.
