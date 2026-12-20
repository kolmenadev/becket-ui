<!-- block display -->

By humans, for agents.

<!-- block heading -->

# The React UI component library for AI coding agents.

<!-- block lead -->

Becket UI gives the agent that builds your app {{componentCount}} components, one set of rules, and
a check that reports what it got wrong. Every screen matches. Every screen carries your brand.

<!-- block actions -->

- [Copy the prompt for your agent](#prompt)
- [Read the agent guide](/agents)
- [GitHub](https://github.com/kolmenadev/becket-ui)

<!-- block prompt -->

```text
{{prompt}}
```

<!-- block license -->

Open source, MIT.

<!-- block problem -->

## Your AI shouldn't invent your buttons.

Ask an agent for a screen and you get a good one. Ask for ten and you get ten designs: a new button,
a new gap, a new blue each time. Nothing is broken and nothing matches. The agent is not careless.
It has no kit to build from and nothing to check against.

<!-- block how -->

## Read the rules. Build. Check.

1. **It reads before it writes.** The agent asks Becket which components exist, their exact props,
   and the rules for using them.
2. **It builds with real parts.** A button is a Becket `Button`, and under it a native `<button>`.
   Styles are compiled CSS; there is nothing to configure.
3. **It checks its own work.** `review_usage` lists what drifted, with the file, the line and the
   fix. The agent repeats until the answer is "No issues found."

<!-- block review -->

```text
{{reviewIssues}}
```

```text
{{reviewClean}}
```

<!-- block brand -->

## Your colors in. Your brand everywhere.

Give the agent your logo or up to three colors. Becket derives a full theme, dark and light, and
every component takes it. Change one value later and the whole app follows.

<!-- block engineering -->

## Real CSS. Real HTML. No provider.

- Styles are compiled CSS, not a CSS-in-JS runtime
- Dark and light are a `data-theme` attribute and CSS variables
- Native elements first: `<button>`, `<dialog>`, `<select>`, `<input>`, `<table>`
- {{componentsUsableWithoutJSCount}} of {{componentCount}} components work without JavaScript, and
  {{componentsWithoutClientJSCount}} ship none; your agent can ask which
- Two packages, one stylesheet import

<!-- block status -->

## What works now, and what doesn't yet.

Becket is a 0.x release, built by one person in the open. This table is kept current.

{{homeStatusTable}}

[See the full status](/status)

<!-- block faq -->

## Questions

### What is Becket UI?

An open-source React UI component library and design system written for AI coding agents:
components, usage rules an agent can read, and a check for what it writes.

### Which agents does it work with?

It is built for agents that use MCP servers.

<!-- TODO(miguel): list the agents it was tested with -->

### Do I need to know React?

No. You need an agent that can install packages.

### Can I use it on an app that already has a UI library?

Becket is made for new projects. It is not designed to sit on top of another library.

<!-- block faq-accessibility -->

### Is it accessible?

{{accessibilityStatement}}

<!-- block faq-javascript -->

### Does it ship JavaScript?

{{componentsWithoutClientJSCount}} of {{componentCount}} components ship none, and
{{componentsUsableWithoutJSCount}} work without it. The rest carry only what they need, and
[the status page](/status#client-javascript-by-component) lists them.

<!-- block faq-price -->

### Is it free?

Yes. MIT licensed, published by Kolmena.

<!-- block closing -->

Becket holds it together.

[Copy the prompt for your agent](#prompt)
