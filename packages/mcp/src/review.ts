import { readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';

import type { Data } from './data';

// The rule in building-with-becket.md each check enforces, as kind:id. rules.test.ts fails on an id
// the guide doesn't have, and gives the reason for each null: a notice about the review, not a rule.
export const guideRules = {
  'no-chakra': 'becket:use-becket-component',
  'no-recipe-classes': 'becket:no-recipe-classes',
  'no-raw-flex-or-grid': 'becket:use-becket-component',
  'no-raw-heading': 'becket:use-becket-component',
  'no-raw-text': 'becket:use-becket-component',
  'no-raw-divider': 'becket:use-becket-component',
  'no-raw-controls': 'becket:use-becket-component',
  'no-color-literals': 'becket:css-token-variables',
  'no-pixel-spacing': 'becket:spacing-tokens',
  'theme-at-root': 'becket:setup-theme-at-root',
  'no-custom-overlay': 'becket:use-becket-component',
  'no-custom-menu': 'becket:use-becket-component',
  'no-custom-tabs': 'becket:use-becket-component',
  'no-custom-tooltip': 'becket:use-becket-component',
  'no-custom-listbox': 'becket:use-becket-component',
  'unknown-export': 'becket:use-becket-component',
  'style-value-missing': 'becket:style-values-shipped',
  'no-static-row-loop': 'house-style:static-rows',
  'line-skipped': null,
  'style-values-skipped': null,
} satisfies Record<string, string | null>;

export type Finding = {
  file?: string;
  line: number;
  rule: keyof typeof guideRules;
  // The guide rule the check enforces, as kind:id; printed at the end of the finding.
  ruleID?: string;
  // primary: the guide fails it. advisory: worth a look, never a failure (a pattern that can be right).
  severity: 'primary' | 'advisory';
  message: string;
  fix: string;
};

// Heuristic on purpose: it flags the patterns agents most often write instead of Becket components.
// css: the rule also reads .css files; the others match JSX.
// style-check keep: the reviewUsage callback runs once per line; inlined, the array and its regexes would be rebuilt on every line.
const lineRules: {
  rule: Finding['rule'];
  severity: Finding['severity'];
  css?: true;
  pattern: RegExp;
  message: string;
  fix: string;
}[] = [
  {
    rule: 'no-chakra',
    severity: 'primary',
    pattern: /from\s+['"]@chakra-ui\//,
    message: 'Imports Chakra UI.',
    fix: "Import the equivalent from '@becket-ui/react'; Becket has no provider.",
  },
  {
    rule: 'no-recipe-classes',
    severity: 'primary',
    css: true,
    // Not after `-`: `var(--beckui--colors-muted)` is a token variable, which the other fixes recommend.
    pattern: /(?<![\w-])beckui--[\w-]+/,
    message: 'Uses a generated .beckui--* class name.',
    fix: 'Use the component and its props; recipe classes are not API.',
  },
  {
    rule: 'no-raw-flex-or-grid',
    severity: 'advisory',
    pattern: /display\s*:\s*['"]?(?:inline-)?(?:flex|grid)/,
    message: 'Lays out with an inline display: flex/grid style.',
    fix: 'Use VStack / HStack / Flex (flex) or SimpleGrid (grid) with gap="xs|sm|md|lg|xl".',
  },
  {
    rule: 'no-raw-heading',
    severity: 'primary',
    pattern: /<h[1-6][\s>]/,
    message: 'Uses a raw h1–h6 element.',
    fix: 'Use <Heading as="h1" size="2xl"> (as sets the level, size sets the look).',
  },
  {
    rule: 'no-raw-text',
    severity: 'advisory',
    pattern: /<(?:p|span)\s[^>]{0,400}style=\{\{[^}]{0,400}(?:fontSize|fontWeight|color)\s*:/,
    message: 'Styles text with an inline style on p/span.',
    fix: 'Use <Text fontSize="sm" color="muted">, or <Text as="strong"> for bold.',
  },
  {
    rule: 'no-raw-divider',
    severity: 'advisory',
    pattern: /<hr[\s/>]|height\s*:\s*1(?:px)?\s*[,}]/,
    message: 'Draws a divider with hr or a 1px element.',
    fix: 'Use <Separator /> (orientation="vertical" inside a row).',
  },
  {
    rule: 'no-raw-controls',
    severity: 'primary',
    pattern: /<(?:button|input|select|textarea)[\s>/]/,
    message: 'Uses a raw form control.',
    fix: 'Use Button, TextField / Field + FieldInput, Select, Textarea, Checkbox, RadioGroup + Radio or Switch.',
  },
  {
    rule: 'no-color-literals',
    severity: 'primary',
    css: true,
    // A quoted hex anywhere but a link target (href="#add", to="#add", url('#fade') name a fragment;
    // `to:` stays a color, as in a gradient's { from, to }). A bare hex
    // only as the value of a color property: after any `:` it would flag "Order: #4521" in text, and
    // a selector (`.border:hover #fade {`) is told apart by the `{` that follows it. color() counts
    // only with a color space, so a JS `color(…)` call doesn't. A relative color from a token
    // that keeps its channels (`oklch(from var(--beckui--…) l c h / 50%)`) is the token with an alpha,
    // like color-mix() of one; a literal channel (`… l c 140`) makes a new color, so it counts. The value of a --beckui--* declaration
    // is a theme override, which set_theme writes, so it never counts.
    pattern:
      /(?<!--beckui--[\w-]+\s*:[^;}]*)(?:(?<!(?:\b(?:href|id)\s*[:=]|\bto\s*=)\s*\{?\s*|url\(\s*)['"`]#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})['"`]|(?<![\w-])(?:(?:background|border|outline|text-decoration|column-rule)(?:-[\w-]+)?|(?:[\w-]+-)?color|fill|stroke|box-shadow|text-shadow|filter|mask|--(?!beckui--)[\w-]+)\s*:[^;{}]*?(?<=[\s(,:])(?<!url\(\s*)#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![\w-])(?![^;{}]*\{)|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\((?!\s*from\s+var\(\s*--beckui--[\w-]+\s*\)\s+(?:l\s+c\s+h|l\s+a\s+b|r\s+g\s+b|h\s+s\s+l|h\s+w\s+b)\s*(?:\/(?:[^()]|\([^()]*\))*)?\))|\bcolor\(\s*(?:srgb(?:-linear)?|display-p3|a98-rgb|prophoto-rgb|rec2020|xyz(?:-d50|-d65)?)\b)/,
    message: 'Uses a literal color.',
    fix: 'Use tokens: color="muted" on Text, or var(--beckui--colors-<token>) in your own CSS (see get_theme).',
  },
  {
    rule: 'no-pixel-spacing',
    severity: 'advisory',
    pattern:
      /\b(?:gap|padding|margin|rowGap|columnGap)(?:Top|Bottom|Left|Right|Inline|Block)?\s*:\s*(?:['"]?\d+(?:px)?['"]?)\s*[,}]/,
    message: 'Sets spacing in pixels.',
    fix: 'Use gap="xs|sm|md|lg|xl" on layout components, or var(--beckui--spacing-<token>) in your own CSS.',
  },
  {
    rule: 'theme-at-root',
    severity: 'primary',
    pattern: /data-theme=/,
    message: 'Sets data-theme on an element in JSX.',
    fix: 'Set the theme once on <html data-theme="dark|light"> at the app root.',
  },
  {
    rule: 'no-custom-overlay',
    severity: 'primary',
    // Becket's Dialog and Drawer take role="alertdialog", so role counts only on another tag opened on
    // the same line; a role on a line of its own is read as one of their props. A hand-built modal
    // with its role on its own line is still caught by aria-modal, which Dialog and Drawer never take.
    // A bare role="dialog" stays primary although a non-modal popup uses it too: no aria-modal says
    // nothing about modality (Dialog and Drawer dropped it), so the fix names the TODO for that case.
    pattern:
      /<(?!(?:Dialog|Drawer)\b)[A-Za-z][\w.]*[^<]{0,400}?\srole\s*=\s*\{?\s*['"`](?:alert)?dialog['"`]|(?:^|\s)aria-modal\b|<dialog(?![\w-])/,
    message:
      'Builds a modal by hand (role="dialog", role="alertdialog", aria-modal or a raw <dialog>).',
    fix: 'Use <Dialog> for a centered modal or <Drawer> for a side panel; for a confirm, pass role="alertdialog" to either. See get_component_example for Dialog or Drawer, and get_guidelines("choosing") to pick between them. A non-modal popup (a date picker panel) has no Becket component yet: keep it and add a TODO that names your ticket or issue for it on the line, such as "TODO (GH-12)".',
  },
  // Becket's Menu, Tabs, Tooltip, Select and Combobox set these roles themselves and take none from
  // the caller, so app code that writes one is building the widget. `\s` before `role` keeps a
  // selector string (querySelector('[role="tab"]')) out; a bare aria-haspopup means "true".
  {
    rule: 'no-custom-menu',
    severity: 'primary',
    pattern:
      /(?:^|\s)(?:role\s*=\s*\{?\s*['"`](?:menu|menubar|menuitem(?:checkbox|radio)?)['"`]|aria-haspopup(?:\s*=\s*\{?\s*(?:['"`](?:menu|true)['"`]|true\b)|(?=\s|\/?>|$)(?!\s*=)))/,
    message: 'Builds a menu by hand (role="menu", role="menuitem" or aria-haspopup).',
    fix: 'Use <Menu label="…"> with a <MenuItem> per action. See get_component_example for Menu, and get_guidelines("choosing") for when a Menu fits.',
  },
  {
    rule: 'no-custom-tabs',
    severity: 'primary',
    pattern: /(?:^|\s)role\s*=\s*\{?\s*['"`](?:tablist|tab|tabpanel)['"`]/,
    message: 'Builds tabs by hand (role="tablist", role="tab" or role="tabpanel").',
    fix: 'Use <Tabs> with <TabList>, a <Tab value> per tab and a <TabPanel value> per panel. See get_component_example for Tabs, and get_guidelines("choosing").',
  },
  {
    rule: 'no-custom-tooltip',
    severity: 'primary',
    pattern: /(?:^|\s)role\s*=\s*\{?\s*['"`]tooltip['"`]/,
    message: 'Builds a tooltip by hand (role="tooltip").',
    fix: 'Use <Tooltip content="…"> around the control; it stays open on hover and focus and closes on Escape. See get_component_example for Tooltip, and get_guidelines("choosing").',
  },
  {
    rule: 'no-custom-listbox',
    severity: 'primary',
    pattern: /(?:^|\s)role\s*=\s*\{?\s*['"`](?:listbox|option|combobox)['"`]/,
    message: 'Builds a listbox by hand (role="listbox", role="option" or role="combobox").',
    fix: 'Use <Select> for a short list, or <Combobox> for a long or searchable one. See get_component_example for Select or Combobox, and get_guidelines("choosing") to pick between them.',
  },
  {
    rule: 'no-custom-overlay',
    severity: 'advisory',
    css: true,
    pattern: /\bposition\s*:\s*['"`]?fixed\b/,
    message: 'Positions an element with position: fixed.',
    fix: 'For a modal or side panel, use <Dialog> or <Drawer> (see get_component_example). A sticky bar can stay.',
  },
];

export function reviewUsage({
  code,
  data,
  file,
}: {
  code: string;
  data: Data;
  file?: string;
}): Finding[] {
  const findings: Finding[] = [];
  // Where each `.map` that renders a hand-written array of objects starts. Only an inline callback
  // counts, and a list the file exports or reads anywhere else is data, so it doesn't.
  const staticRowLoops = new Set<number>();
  if (!file?.endsWith('.css') && /\.\s*map\b/.test(code)) {
    // Comments blanked and strings turned to `_`, at the same length so positions line up with `code`.
    // An escaped character goes too: `/\(/` opens no paren.
    const masked = code.replace(
      /(?<!:)\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\$])*`|\\./g,
      (text) => (/^\/[/*]/.test(text) ? ' ' : '_').repeat(text.length),
    );
    const closers = new Map<number, number>();
    const openers = new Map<number, number>();
    const open: number[] = [];
    for (const { 0: bracket, index } of masked.matchAll(/[()[\]{}]/g)) {
      const opener = open.at(-1);
      if ('([{'.includes(bracket)) open.push(index);
      // A closer that doesn't fit the last opener is JSX text, such as "a) First".
      else if (opener !== undefined && '([{'.indexOf(masked[opener]) === ')]}'.indexOf(bracket)) {
        closers.set(opener, index);
        openers.set(index, opener);
        open.pop();
      }
    }
    // `end` is where the array, or its name, ends; `lastRead` is where its name is last read.
    const loops: { end: number; lastRead: number }[] = [];
    const reads = new Map<string, number[]>();
    for (const { index: start } of masked.matchAll(/\[(?=\s*\{)/g)) {
      const last = closers.get(start);
      if (last === undefined) continue;
      let at = start + 1;
      for (;;) {
        const element = Object.assign(/(?:\s*as\s+const\b)?[\s,]*\{/y, { lastIndex: at }).exec(
          masked,
        );
        if (!element) break;
        at = (closers.get(at + element[0].length - 1) ?? last) + 1;
      }
      if (!/^(?:\s*as\s+const\b)?[\s,]*$/.test(masked.slice(at, last))) continue;
      // `([…] as const)` and `([…] satisfies Row[])`: the array ends at its own paren, but never at a
      // call's, whose result is another value.
      const head = masked.slice(Math.max(0, start - 100), start).trimEnd();
      const paren = /(?:^|[^\w$)\]>\s]|=>|\breturn)\s*\($/.test(head)
        ? Math.max(0, start - 100) + head.length - 1
        : -1;
      const close = closers.get(paren);
      const isGrouped =
        close !== undefined &&
        /^\s*(?:(?:as|satisfies)\b[\s\S]*)?$/.test(masked.slice(last + 1, close));
      const end = (isGrouped ? close : last) + 1;
      const declaration = /(\bexport\s+)?\bconst\s+([\w$]+)\s*(?::[^=;]*)?=\s*$/.exec(
        masked.slice(Math.max(0, start - 300), isGrouped ? paren : start),
      );
      if (!declaration || /^\s*[.?[(&|]/.test(masked.slice(end, end + 100)))
        loops.push({ end, lastRead: 0 });
      else if (!declaration[1]) reads.set(declaration[2], []);
    }
    if (reads.size > 0)
      for (const { 0: name, index } of masked.matchAll(/(?<![\w$]|(?<!\.\.)\.)[A-Za-z_$][\w$]*/g))
        // `typeof rows` in a type isn't a read.
        if (!/\b(?:const|typeof)\s+$/.test(masked.slice(Math.max(0, index - 20), index)))
          reads.get(name)?.push(index + name.length);
    for (const [end, ...rest] of reads.values())
      if (end !== undefined) loops.push({ end, lastRead: rest.at(-1) ?? 0 });
    for (const { end, lastRead } of loops) {
      const call = /^\s*\??\.\s*map\s*\(/.exec(masked.slice(end, end + 100));
      if (!call) continue;
      const opener = end + call[0].length;
      const close = closers.get(opener - 1) ?? 0;
      // A read inside the loop (`index < rows.length - 1`) goes away with the loop.
      if (lastRead > close) continue;
      // The callback's start is enough to see what it returns, and bounds nested loops.
      const callback = masked.slice(opener, Math.min(close, opener + 2000));
      const params = /^\s*function\b[^(]{0,100}\(/.exec(callback);
      let at = params
        ? callback.indexOf('{', (closers.get(opener + params[0].length - 1) ?? opener) - opener)
        : callback.indexOf('=>') + 2;
      let own = /^\s*\{?/.exec(callback.slice(at))?.[0] ?? '';
      at += own.length;
      // A `return` inside a nested function isn't the callback's own, so function bodies are left out:
      // a `{` after `=>`, or after a `)`, with or without a return type, that doesn't close an `if`, a
      // loop, a `switch` or a `catch`.
      for (const { index: brace } of callback.matchAll(/\{/g)) {
        if (brace < at) continue;
        const before = callback.slice(at, brace).trimEnd();
        const signature = /\)(?:\s*:\s*[\w$][^;(){}=]{0,200})?$/.exec(before.slice(-220));
        const paren =
          openers.get(opener + at + before.length - (signature?.[0].length ?? 0)) ?? opener;
        if (
          before.endsWith('=>') ||
          (signature &&
            !/\b(?:if|for|await|while|switch|catch)\s*$/.test(masked.slice(paren - 10, paren)))
        ) {
          own += before;
          at = (closers.get(opener + brace) ?? close) + 1 - opener;
        }
      }
      if (
        /^(?:\s*\{[\s\S]*\breturn\b)?(?:(?:[^;{<]|<\s){0,200}(?:\?|&&|\|\||:))?[\s(]*<[A-Za-z>]/.test(
          own + callback.slice(at),
        )
      )
        staticRowLoops.add(end + call[0].indexOf('.'));
    }
  }
  let offset = 0;
  // Parens still open in a defineBecketTheme( call. A theme's colors are literals by design (set_theme
  // returns them as defineBecketTheme code), so no-color-literals reads only what's outside the call.
  let themeDepth = 0;
  // A /* … */ comment still open from an earlier line, so its lines' parens and mentions aren't code.
  let isInBlockComment = false;
  // The property name of a declaration still open from an earlier line: Prettier puts a long value on
  // the lines after its name, and the override exemption and the bare-hex check both read the name.
  let openDeclaration = '';
  // style-check keep: sticky, tested at each position of each line; inlined, it would be rebuilt per character.
  const themeCall = /\bdefineBecketTheme\s*\(/y;
  code.split('\n').forEach((text, index) => {
    // style-check keep: evaluation order; read before the next statement moves `offset` to the line after.
    const lineStart = offset;
    offset += text.length + 1;
    let outsideTheme = text;
    // The same text with comments and strings blanked too, for finding where a declaration ends: a `;` in
    // /* brand; */ is no delimiter. A line the walk below skips has neither comments nor a theme call.
    let boundary = text;
    // A line that can't open, continue or comment out a call skips the scan below, which a 40,000-line
    // file would feel.
    if (themeDepth > 0 || isInBlockComment || /defineBecketTheme|\/\*|\/\//.test(text)) {
      // Strings and comments blanked to spaces of the same length, so a paren or a defineBecketTheme(
      // mention in one isn't read as code, and positions still line up with `text`. One walk forward,
      // leftmost first, so the `//` in 'https://…' stays a string and the apostrophe in /* brand's */
      // stays a comment. A /* with no */ on its line opens a comment that the next lines continue.
      // Regex literals aren't blanked: per line they can't be told from division.
      let counted = '';
      let quoteAt = -1;
      // A quote with no match on its line is code, and the walk goes back to just after it. No later
      // quote of the same kind can close either, so each kind goes back once and a line costs a few
      // passes at most, however many quotes it has.
      let unclosed = '';
      for (let at = 0; at < text.length; at += 1) {
        if (isInBlockComment) {
          if (text.startsWith('*/', at)) {
            counted += ' ';
            at += 1;
            isInBlockComment = false;
          }
          counted += ' ';
        } else if (quoteAt >= 0) {
          if (text[at] === '\\') at += 1;
          else if (text[at] === text[quoteAt]) {
            counted += ' '.repeat(at + 1 - quoteAt);
            quoteAt = -1;
          }
        } else if (
          text.startsWith('//', at) &&
          // CSS has no `//` comment, and SCSS or code without a file name can hold an unquoted
          // url(https://…) or url(//…): a `//` after a scheme's `:` or a url( is part of the address.
          // The look-back is a few characters, not the whole line, so a minified line of URLs stays linear.
          !file?.endsWith('.css') &&
          text[at - 1] !== ':' &&
          !/url\(\s{0,8}$/i.test(text.slice(Math.max(0, at - 12), at))
        ) {
          counted += ' '.repeat(text.length - at);
          break;
        } else if (text.startsWith('/*', at)) {
          counted += '  ';
          at += 1;
          isInBlockComment = true;
        } else if (`'"\``.includes(text[at]) && !unclosed.includes(text[at])) quoteAt = at;
        else counted += text[at];
        if (quoteAt >= 0 && at >= text.length - 1) {
          unclosed += text[quoteAt];
          counted += text[quoteAt];
          at = quoteAt;
          quoteAt = -1;
        }
      }
      // Each call ends where its own parens balance, so a wrapping call's `)` stays outside, and the
      // search resumes there for the next call on the line.
      outsideTheme = '';
      boundary = '';
      for (let at = 0; at < text.length; at += 1) {
        if (themeDepth === 0) {
          themeCall.lastIndex = at;
          if (!themeCall.test(counted)) {
            outsideTheme += text[at];
            boundary += counted[at];
            continue;
          }
          at = themeCall.lastIndex - 1;
          outsideTheme += ' ';
          boundary += ' ';
        }
        if (counted[at] === '(') themeDepth += 1;
        if (counted[at] === ')') themeDepth -= 1;
      }
    }
    // style-check keep: evaluation order; read with the declaration open before the line, which the next statement replaces.
    const continued = `${openDeclaration} ${outsideTheme}`;
    // The line's last `;`, `{`, `}` or property name decides: a delimiter closes the declaration, a name
    // opens one, and a line with neither continues the one before it. A name counts only where a
    // declaration starts (the line's start, or after `{` or `;`), so the `https:` in a url() or a
    // prose line ending in "color:" doesn't replace it. Comments, strings and url()s are blanked first, so
    // the `;` in /* brand; */ or url("data:image/png;base64,…") doesn't close it. Strings go before url()s,
    // so a `)` quoted in url("a)b;c.png") doesn't end the url early. Neither needs its closing quote or
    // paren, so every start matches and the blanking never rescans the line.
    openDeclaration =
      ([
        ...boundary
          .replace(/(['"`])(?:\\.?|(?!\1)[^\\])*(?:\1|$)/g, ' ')
          .replace(/url\([^)]*(?:\)|$)/g, ' ')
          .matchAll(/(?:^|[;{])\s*([\w-]+\s*:)|[;{}]/g),
      ].at(-1) ?? ['', openDeclaration])[1] ?? '';
    // Every later line runs the color pattern over the carried name, so a crafted name of thousands of
    // characters would stall the server; no CSS property name comes near 64.
    if (openDeclaration.length > 64) openDeclaration = '';
    // A minified bundle on one line would make every pattern scan it whole; say so instead of going quiet.
    if (text.length > 2000) {
      // A line that isn't checked carries no name into the lines after it either.
      openDeclaration = '';
      findings.push({
        file,
        line: index + 1,
        rule: 'line-skipped',
        severity: 'advisory',
        message: 'The line is over 2,000 characters and was not checked.',
        fix: 'Review the source file, not the minified output.',
      });
      return;
    }
    // A reference can't start with `<`, so a copied placeholder such as `TODO (<reference>)` doesn't
    // count. The `)` is found with includes, not `[^)]*\)`, which rescans the rest of the line from
    // every unclosed `TODO (` and turns quadratic.
    // style-check keep: read twice, for where the reference starts and the `)` after it.
    const reference = /TODO\s*\(\s*[^)\s<]/.exec(text);
    if (reference && text.includes(')', reference.index + reference[0].length)) return;
    for (const { pattern, css, ...rule } of lineRules) {
      if (
        pattern.test(rule.rule === 'no-color-literals' ? continued : text) &&
        (css || !file?.endsWith('.css'))
      )
        findings.push({ ...rule, file, line: index + 1 });
    }
    for (const { index: at } of text.matchAll(/\.\s*map\b/g))
      if (staticRowLoops.has(lineStart + at))
        findings.push({
          file,
          line: index + 1,
          rule: 'no-static-row-loop',
          severity: 'advisory',
          message: 'Loops over a hand-written array of objects.',
          fix: 'Write each row out and extract a component at the third copy. Keep the loop for rows from props, state, a hook or an API. See get_guidelines("abstraction").',
        });
  });
  // style-check keep: the loop below checks every imported name against this set; inlined, it would be rebuilt per name.
  const known = new Set([
    ...data.catalog.components.flatMap((component) => [
      ...component.exports,
      ...component.hooks,
      ...component.types,
    ]),
    ...data.catalog.helpers.flatMap((helper) => [...helper.exports, ...helper.types]),
  ]);
  // Line numbers grow from the previous import's position, so the code is never re-split from the start.
  let line = 1;
  let counted = 0;
  // `[^{}]` stops at the next `{`: with `[^}]`, each unclosed `import {` scanned to the end of the
  // file, so a file of them took quadratic time.
  for (const match of code.matchAll(
    /import\s+(?:type\s+)?\{([^{}]*)\}\s+from\s+['"]@becket-ui\/react['"]/g,
  )) {
    line += code.slice(counted, match.index).split('\n').length - 1;
    counted = match.index;
    for (const raw of match[1].split(',')) {
      const name = raw
        .replace(/^\s*type\s+/, '')
        .split(/\s+as\s+/)[0]
        .trim();
      if (name && !known.has(name)) {
        findings.push({
          file,
          line,
          rule: 'unknown-export',
          severity: 'primary',
          // Only a plain identifier is echoed; anything else is document text that must not reach the agent.
          message: `"${/^[A-Za-z_$][\w$]*$/.test(name) ? name : '<unrecognised value>'}" is not exported by @becket-ui/react.`,
          fix: 'Check list_components; compose existing components instead of inventing one.',
        });
      }
    }
  }
  // A style-prop value with no class in index.css renders nothing. The prop types reject it now,
  // but plain JavaScript and casts still get through. Whole tags are matched, not lines,
  // so props on their own lines count. Only literal values are read: responsive objects and
  // variables are out of scope.
  // A walk covers a tag's attributes, not its children, so normal code walks each character once,
  // or twice inside JSX passed as a prop. A file of unclosed tags would walk 4,000 per tag, so the
  // file gets four per character, and the rule says where it stopped.
  let budget = code.length * 4 + 100_000;
  for (const tag of code.matchAll(/<(Stack|HStack|VStack|Flex|Grid|SimpleGrid|Text)\b/g)) {
    // Walks to the `>` that closes this tag. `contexts` follows where the walk is: `tag` (attributes,
    // where quotes open strings), `js` (inside braces: strings and comments), `text` (the children of
    // JSX inside a prop, where an apostrophe is only text) and `close` (a closing tag). So `=>`,
    // `count < 1`, `// the user's choice`, nested handlers and `{<b>Don't</b>}` don't end the tag.
    // `own` keeps the tag's own text, with strings, comments and everything nested turned to `_`, so
    // a nested tag's props aren't read as this tag's. The walk stops after 4,000 characters.
    const contexts = ['tag'];
    let own = '';
    let quote = '';
    let comment = '';
    // The last few characters of code seen, without comments or string contents, and with each run
    // of whitespace as one space so `else return` stays two words.
    let recent = '';
    let end = tag.index + tag[0].length;
    for (; end < code.length && end - tag.index < 4000 && budget > 0; end += 1) {
      budget -= 1;
      const char = code[end];
      const context = contexts.at(-1);
      // The character that closes a comment or a string isn't code, so this is read before the branches change them.
      // style-check keep: evaluation order; read before the branches below change `comment` and `quote`.
      const wasCode = !comment && !quote;
      if (comment) {
        if (comment === 'line' ? char === '\n' : char === '/' && code[end - 1] === '*')
          comment = '';
      } else if (quote) {
        if (char === quote) quote = '';
      } else if (context === 'text') {
        if (char === '{') contexts.push('js');
        else if (char === '<') contexts.push(code[end + 1] === '/' ? 'close' : 'tag');
      } else if (context === 'close') {
        // The closing tag ends the element, and with it the text it held.
        if (char === '>') contexts.length -= 2;
      } else if (char === '/' && (code[end + 1] === '/' || code[end + 1] === '*')) {
        comment = code[end + 1] === '/' ? 'line' : 'block';
      } else if (char === '"' || char === "'" || (context === 'js' && char === '`')) quote = char;
      else if (char === '{') contexts.push('js');
      else if (char === '}' && context === 'js') contexts.pop();
      else if (context === 'tag' && char === '>') {
        if (contexts.length === 1) break;
        // A nested element: self-closing ends it, otherwise its children follow.
        contexts.pop();
        if (code[end - 1] !== '/') contexts.push('text');
      } else if (context === 'tag' && char === '<' && contexts.length === 1) break;
      // In JavaScript, `<` opens JSX only where an expression starts: after `(`, `=>`, `?`, `return`, `yield`…,
      // whatever whitespace or comments come between. So the comparison in `count < 1` and the
      // generic in `useState<string>()` don't.
      else if (
        context === 'js' &&
        char === '<' &&
        /[A-Za-z>]/.test(code[end + 1] ?? '') &&
        /(?:[(,=:?&|{[}>]|(?:^|[^\w$])(?:return|yield|await|case)) ?$/.test(recent)
      ) {
        contexts.push('tag');
      }
      if (wasCode && !comment && !quote)
        recent = `${recent}${/\s/.test(char) ? (recent.endsWith(' ') ? '' : ' ') : char}`.slice(-8);
      own += contexts.length > 1 || quote || comment ? '_' : char;
    }
    if (budget <= 0) {
      findings.push({
        file,
        line: code.slice(0, tag.index).split('\n').length,
        rule: 'style-values-skipped',
        severity: 'advisory',
        message:
          'Style values were not checked from this line on: the file has too many unclosed tags.',
        fix: 'Review the source file, not generated or minified output.',
      });
      break;
    }
    if (code[end] !== '>') continue;
    for (const attribute of own.matchAll(/\s(gap|fontSize|color)=/g)) {
      const [, prop] = attribute;
      // Text takes fontSize and color; the layout components take gap.
      if ((prop === 'gap') === (tag[1] === 'Text')) continue;
      const list = new Map([
        ['gap', { values: data.styleValues.gapValues, cssVar: 'spacing' }],
        ['fontSize', { values: data.styleValues.textFontSizeValues, cssVar: 'font-sizes' }],
        ['color', { values: data.styleValues.textColorValues, cssVar: 'colors' }],
      ]).get(prop);
      // The literal right after the `=`: a quoted string, or a string or number in braces. Anything
      // else (a responsive object, a variable) leaves it undefined.
      const value = Object.assign(
        /"([^"]*)"|'([^']*)'|\{\s*(?:"([^"]*)"|'([^']*)'|(-?[\d.]+))\s*\}/y,
        { lastIndex: tag.index + tag[0].length + attribute.index + attribute[0].length },
      )
        .exec(code)
        ?.slice(1)
        .find((literal) => literal !== undefined);
      if (value === undefined || !list || list.values.includes(value)) continue;
      // +1 steps past the whitespace before the prop, so a prop on its own line gets that line.
      const before = code.slice(0, tag.index + tag[0].length + attribute.index + 1).split('\n');
      // style-check keep: inlined at both reads, the whole code would be split twice per prop.
      const line = code.split('\n')[before.length - 1];
      // The same reference rule as the line rules above, with the same linear `)` lookup: this path
      // has no 2,000-character limit.
      // style-check keep: read twice, for where the reference starts and the `)` after it.
      const reference = /TODO\s*\(\s*[^)\s<]/.exec(line);
      if (reference && line.includes(')', reference.index + reference[0].length)) continue;
      // Only a short token-like value is echoed; anything else is document text that must not reach the agent.
      const shown = `${prop}="${/^[\w.#%-]{1,24}$/.test(value) ? value : '<unrecognised value>'}"`;
      findings.push({
        file,
        line: before.length,
        rule: 'style-value-missing',
        severity: 'primary',
        message: `${tag[1]} ${shown} has no class in @becket-ui/tokens/index.css, so it renders nothing.`,
        fix: `Replace ${shown} with one of ${list.values.join(', ')}. For any other value, use className or style with var(--beckui--${list.cssVar}-<token>).`,
      });
    }
  }
  return findings
    .map((finding) => ({ ...finding, ruleID: guideRules[finding.rule] ?? undefined }))
    .toSorted((a, b) => a.line - b.line);
}

// Symlinks are never followed, so a link inside the working directory can't lead out of it.
// `found` is a Set so overlapping paths count each file once, and the walk stops at the 501st file instead of finishing first.
export function listFiles({
  path,
  found,
  extensions = ['.tsx', '.jsx', '.ts', '.css'],
  skipped = ['node_modules', 'dist', 'build', '.git', '.next', 'coverage'],
}: {
  path: string;
  found: Set<string>;
  extensions?: string[];
  skipped?: string[];
}): void {
  if (statSync(path).isFile()) {
    if (extensions.includes(extname(path))) found.add(path);
  } else {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      if (entry.isDirectory() && !skipped.includes(entry.name))
        listFiles({ path: join(path, entry.name), found, extensions, skipped });
      if (entry.isFile()) listFiles({ path: join(path, entry.name), found, extensions, skipped });
    }
  }
  if (found.size > 500) throw new Error('Over the limit of 500 files. Pass a narrower folder.');
}

// A file name from the user's repo goes into the agent's context, so it's echoed only when it holds
// plain path characters: a name can't pass planted text off as the server's own. The separator is
// tested as `/`, so a Windows path shows unchanged.
export function formatPath(path: string): string {
  return /^[\w./@()[\]+~-]{1,200}$/.test(path.split(sep).join('/')) ? path : '<unrecognised value>';
}

// Files and folders under the working directory only; anything else throws a message the agent can act on.
export function reviewPaths({
  paths,
  data,
  cwd = process.cwd(),
}: {
  paths: string[];
  data: Data;
  cwd?: string;
}): Finding[] {
  const base = realpathSync(cwd);
  const found = new Set<string>();
  for (const path of paths) {
    let real: string;
    try {
      real = realpathSync(resolve(base, path));
    } catch {
      throw new Error(`"${path}" does not exist under ${base}.`);
    }
    const inside = relative(base, real);
    if (inside === '..' || inside.startsWith(`..${sep}`) || isAbsolute(inside)) {
      throw new Error(
        `"${path}" is outside the working directory (${base}). review_usage reads files under it only.`,
      );
    }
    listFiles({ path: real, found });
  }
  const files = [...found];
  if (files.length === 0) throw new Error('No .tsx, .jsx, .ts or .css files found in those paths.');
  return files.flatMap((file) => {
    if (statSync(file).size > 1024 * 1024)
      throw new Error(
        `${formatPath(relative(base, file))} is over 1 MB; review_usage reads files up to that size.`,
      );
    // The review reads the real name (a .css file is checked as CSS); only what it reports is screened.
    return reviewUsage({ code: readFileSync(file, 'utf8'), data, file: relative(base, file) }).map(
      (finding) => ({ ...finding, file: formatPath(relative(base, file)) }),
    );
  });
}

export function formatReview(findings: Finding[]): string {
  const primary = findings.filter((finding) => finding.severity === 'primary');
  const advisory = findings.filter((finding) => finding.severity === 'advisory');
  const [primaryLines, advisoryLines] = [primary, advisory].map((items) =>
    items
      .map(
        (finding) =>
          `- ${finding.file ? `${finding.file}:` : 'line '}${finding.line} [${finding.rule}] ${finding.message} Fix: ${finding.fix}${finding.ruleID ? ` [${finding.ruleID}]` : ''}`,
      )
      .join('\n'),
  );
  const advisories =
    advisory.length === 0
      ? ''
      : `\n\n${advisory.length} advisory (worth a look, never a failure):\n${advisoryLines}`;
  if (primary.length === 0) {
    return `No issues found. The code follows the Becket app-code guide for everything this check covers (layout, text, controls, overlays, menus, tabs, tooltips, listboxes, colors, spacing, style values, static rows, theme, imports).${advisories}`;
  }
  return `${primary.length} issue(s):\n${primaryLines}${advisories}\n\nFix them and run review_usage again. A line with a TODO that names a ticket or issue, such as "TODO (GH-12)", is treated as an acknowledged gap.`;
}
