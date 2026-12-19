import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { loadData, type Data } from './data';
import { doctor } from './doctor';
import { formatReview, reviewPaths, reviewUsage } from './review';
import { setTheme } from './theme/setTheme';
import { suggestTheme } from './theme/suggestTheme';
import {
  componentExample,
  componentProps,
  guidelines,
  installation,
  listComponents,
  theme,
} from './tools';

// as const: the MCP SDK types a text block's `type` as the literal 'text'.
const text = (value: string) => ({ content: [{ type: 'text' as const, text: value }] });

export function createServer(data: Data = loadData()): McpServer {
  const server = new McpServer({ name: 'becket-ui', version: data.catalog.version });
  const readOnly = { readOnlyHint: true, openWorldHint: false };

  server.registerTool(
    'installation',
    {
      title: 'Install Becket UI',
      description:
        'How to install and set up Becket UI in a React app: packages, the one CSS import, and the theme on <html>.',
      annotations: readOnly,
    },
    async () => text(installation(data)),
  );

  server.registerTool(
    'list_components',
    {
      title: 'List Becket components',
      description:
        'Every public Becket UI component by group, with its parts and whether it needs client JS.',
      annotations: readOnly,
    },
    async () => text(listComponents(data)),
  );

  server.registerTool(
    'get_component_props',
    {
      title: 'Get component props',
      description:
        'Exact props of a Becket component (TypeScript declarations) and its recipe variant values. Accepts a component or part name, e.g. Button, CardHeader, SearchIcon.',
      inputSchema: z.object({
        name: z.string().max(128).describe('Component or part name, e.g. "Card" or "CardHeader"'),
      }),
      annotations: readOnly,
    },
    async ({ name }) => text(componentProps(data, name)),
  );

  server.registerTool(
    'get_component_example',
    {
      title: 'Get component examples',
      description:
        'Usage examples for a Becket component (its Storybook stories). Optionally pick one story by name.',
      inputSchema: z.object({
        name: z.string().max(128).describe('Component name, e.g. "Dialog"'),
        story: z.string().max(128).optional().describe('Story name, e.g. "Open"'),
      }),
      annotations: readOnly,
    },
    async ({ name, story }) => text(componentExample({ data, name, story })),
  );

  server.registerTool(
    'get_theme',
    {
      title: 'Get theme tokens',
      description:
        'Becket design tokens with dark and light values: colors, spacing, radii, sizes, font-sizes, shadows.',
      inputSchema: z.object({
        group: z
          .enum(['colors', 'spacing', 'radii', 'sizes', 'font-sizes', 'shadows'])
          .optional()
          .describe('One token group; omit for all'),
      }),
      annotations: readOnly,
    },
    async ({ group }) => text(theme(data, group)),
  );

  server.registerTool(
    'get_guidelines',
    {
      title: 'Get the Becket app-code guide',
      description:
        "Rules for writing app code with Becket: which component replaces each raw element, props-then-tokens styling, abstraction, state, accessibility. Each rule is tagged becket (using Becket) or house-style (the code style Becket UI's own code follows); pass kind to get one. Read before writing UI.",
      inputSchema: z.object({
        topic: z
          .string()
          .max(128)
          .optional()
          .describe(
            'Section filter, e.g. "component", "tokens", "accessibility", "example", "checklist"',
          ),
        kind: z
          .enum(['becket', 'house-style', 'all'])
          .optional()
          .describe(
            '"becket" for the rules about using Becket only, "house-style" for the code-style rules only; default "all"',
          ),
      }),
      annotations: readOnly,
    },
    async ({ topic, kind }) => text(guidelines({ data, topic, kind })),
  );

  server.registerTool(
    'review_usage',
    {
      title: 'Review Becket usage',
      description:
        'Check React code against the Becket app-code guide: raw layout/text/controls, hand-built modals, menus, tabs, tooltips and listboxes, literal colors, pixel spacing, recipe classes, loops over hand-written rows, Chakra imports, unknown exports. Pass pasted `code`, or `paths` (files or folders under the working directory with .tsx, .jsx, .ts or .css) to report each file and line. Findings are primary (the check fails) or advisory (worth a look, never a failure). Run before finishing.',
      inputSchema: z.object({
        code: z.string().max(500_000).optional().describe('The TSX/JSX source to review'),
        paths: z
          .array(z.string().max(512))
          .max(50)
          .optional()
          .describe('Files or folders under the working directory, e.g. ["src/app"]'),
      }),
      outputSchema: z.object({
        primary: z.number().describe('Findings that fail the check'),
        advisory: z.number().describe('Findings worth a look that never fail it'),
        findings: z.array(
          z.object({
            file: z.string().optional(),
            line: z.number(),
            rule: z.string(),
            ruleID: z
              .string()
              .optional()
              .describe('The guide rule the check enforces, as kind:id (see get_guidelines)'),
            severity: z.enum(['primary', 'advisory']),
            message: z.string(),
            fix: z.string(),
          }),
        ),
      }),
      annotations: readOnly,
    },
    async ({ code, paths }) => {
      if (code === undefined && !paths?.length)
        return { ...text('Pass `code` or `paths`.'), isError: true };
      try {
        const findings = [
          ...(code === undefined ? [] : reviewUsage({ code, data })),
          ...(paths?.length ? reviewPaths({ paths, data }) : []),
        ];
        return {
          ...text(formatReview(findings)),
          structuredContent: {
            primary: findings.filter((finding) => finding.severity === 'primary').length,
            advisory: findings.filter((finding) => finding.severity === 'advisory').length,
            findings,
          },
        };
      } catch (error) {
        return { ...text(error instanceof Error ? error.message : String(error)), isError: true };
      }
    },
  );

  server.registerTool(
    'doctor',
    {
      title: "Check an app's Becket setup",
      description:
        'Check a whole app (a folder under the working directory, default ".") for Becket setup mistakes: Becket installed, its version equal to this server\'s, react and react-dom 19, @becket-ui/tokens/index.css imported exactly once, data-theme set, no Chakra UI. Each failure says how to fix it. Reads files, changes nothing. Run when starting in an app or when components render unstyled.',
      inputSchema: z.object({
        path: z
          .string()
          .max(512)
          .optional()
          .describe('The app root under the working directory, e.g. "apps/web". Default "."'),
      }),
      outputSchema: z.object({
        failed: z.number().describe('Checks that failed'),
        checks: z.array(z.object({ id: z.string(), passes: z.boolean(), message: z.string() })),
      }),
      annotations: readOnly,
    },
    async ({ path }) => {
      try {
        const checks = doctor({ path, data });
        const failed = checks.filter((check) => !check.passes);
        return {
          ...text(
            [
              failed.length === 0
                ? `All ${checks.length} checks pass.`
                : `${failed.length} check(s) failed:\n${failed.map((check) => `- [${check.id}] ${check.message}`).join('\n')}\n`,
              `Passed: ${
                checks
                  .filter((check) => check.passes)
                  .map((check) => check.id)
                  .join(', ') || 'none'
              }.`,
            ].join('\n'),
          ),
          structuredContent: { failed: failed.length, checks },
        };
      } catch (error) {
        return { ...text(error instanceof Error ? error.message : String(error)), isError: true };
      }
    },
  );

  // Caps with room above real tokens (the longest key, fillNeutralHover, is 16 characters), so the
  // SDK refuses an oversized string before it reaches the theme code.
  const key = z.string().max(32);
  const css = z.string().max(64);
  const tokens = z.record(key, css);
  server.registerTool(
    'set_theme',
    {
      title: 'Set a brand theme',
      description:
        'Becket UI is designed toward WCAG 2.2 AA; conformance not yet verified. Give one to three brand colors (Becket derives every color token) and/or exact tokens. Returns the CSS to write, the same theme as defineBecketTheme() code, why each value was chosen, a contrast report, and a DESIGN.md for design tools such as Impeccable. Writes nothing; you write the files. For a logo, image URL or brand manual, call suggest_theme first.',
      inputSchema: z.object({
        brand: z
          .array(css)
          .min(1)
          .max(3)
          .optional()
          .describe('Brand colors, most important first: hex, rgb(), hsl() or oklch()'),
        colors: z
          .record(key, z.union([css, z.record(key, css)]))
          .optional()
          .describe(
            'Exact color tokens to keep, e.g. { "background": { "dark": "#101820", "light": "#ffffff" } }. With brand, these are pinned and the rest is derived.',
          ),
        fonts: tokens.optional().describe('{ "sans": "Inter", "mono": "JetBrains Mono" }'),
        radii: tokens.optional().describe('none, sm, md, lg, xl, full, e.g. { "md": "0.25rem" }'),
        fontSizes: tokens
          .optional()
          .describe('{ "base": "1rem" } resizes all text; xs–6xl override single steps'),
        spacing: tokens
          .optional()
          .describe('{ "unit": "0.25rem" } resizes all spacing; textUnit (em) spacing inside text'),
        sizes: tokens.optional().describe('{ "field": "16rem" }'),
        density: z
          .record(key, z.record(key, z.object({ px: css.optional(), py: css.optional() })))
          .optional()
          .describe('Component padding, e.g. { "button": { "md": { "px": "0.75rem" } } }'),
      }),
      annotations: readOnly,
    },
    async (input) => text(setTheme({ input, data })),
  );

  server.registerTool(
    'suggest_theme',
    {
      title: 'Suggest a brand theme',
      description:
        'Read a logo (PNG, JPEG, SVG) or a brand manual (PDF) and suggest Becket brand tokens: colors, plus fonts, corner radius and text size when a manual states them. Returns what it found and a step-by-step script: ask the user one decision at a time, then call set_theme with what they confirm. Pass exactly one of path, url (public https) or base64. For an image only pasted in chat, pass the colors you see in `colors` instead.',
      inputSchema: z.object({
        path: z
          .string()
          .max(2_048)
          .optional()
          .describe('Local file path, absolute or relative to the working directory'),
        url: z.string().max(2_048).optional().describe('Public https URL of the image or PDF'),
        base64: z
          .string()
          .max(34_000_000)
          .optional()
          .describe('File contents as base64 or a data: URL'),
        colors: z
          .array(z.string().max(64))
          .min(1)
          .max(8)
          .optional()
          .describe(
            'Colors you read from an image you can see but cannot pass as a file, most prominent first',
          ),
      }),
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async (input) => text(await suggestTheme(input)),
  );

  return server;
}
