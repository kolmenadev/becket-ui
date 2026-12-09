## T01  `packages/tokens/theme/derive.mjs` line 170

Earlier comment: **Indicator follows focusRing without checking textOnIndicator contrast**

Please verify: this could not be confirmed against the repository. `indicator` is set to the focusRing fit, which only targets 3:1 against the canvases. `contrast.mjs` keeps a required pair `textOnIndicator` on `indicator` (the check glyph on a checked Checkbox, etc.) at text contrast. For a brand fitted darker to reach 3:1 on the light canvas (e.g. the purple brand this comment mentions), `neutral.900` ink on that indicator can fall well below 4.5:1, so a derived theme fails a required pair and checked marks lose legibility (WCAG 1.4.11 / 1.4.3). The new derivation step introduces this, and nothing in the hunk fits or re-checks `textOnIndicator`.

The author's last reply:

> Added to the code in 2847623, so the argument is next to the line: the comment above the `focusRing` fit in `derive.mjs` now says why a mark at 3.1:1 on both canvases is at least 3.1:1 against `textOnIndicator`. The ink is white in light, lighter than either canvas, and `neutral.900` in dark, no lighter than either canvas. `contrast.mjs` requires that pair at 3:1.

Lines of `packages/tokens/theme/contrast.mjs` the thread points to:

```
23:     'neutral.600': 'oklch(0.55 0.014 62)',
24:     'neutral.700': 'oklch(0.45 0.014 60)',
25:     'neutral.800': 'oklch(0.35 0.015 60)',
26:     'neutral.900': 'oklch(0.22 0.015 60)',
27:     white: 'oklch(99% 0 0)',
28:     background: '{neutral.900}',
29:     text: '{neutral.50}',
30:     muted: '{neutral.300}',
31:     surface: '{neutral.800}',
36:     fillNeutral: '{neutral.800}',
37:     fillNeutralHover: '{neutral.700}',
38:     textOnNeutral: '{neutral.50}',
39:     textOnBrand: '{neutral.900}',
40:     backdrop: 'oklch(0 0 0 / 0.55)',
41:     danger: 'oklch(0.76 0.16 25)',
42:     accent: 'oklch(0.86 0.12 125)',
43:     link: '{primary}',
44:     focusRing: '{primary}',
45:     indicator: '{primary}',
46:     textOnIndicator: '{neutral.900}',
47:     linkHover: 'oklch(0.78 0.13 78)',
48:     linkVisited: 'oklch(0.72 0.12 125)',
49:     warning: 'oklch(0.74 0.16 42)',
66:     danger: 'oklch(0.48 0.20 25)',
67:     accent: 'oklch(0.38 0.14 125)',
68:     link: 'oklch(0.54 0.12 70)',
69:     focusRing: 'oklch(0.54 0.12 70)',
70:     indicator: 'oklch(0.54 0.12 70)',
71:     textOnIndicator: '{white}',
72:     linkHover: 'oklch(0.46 0.11 70)',
73:     linkVisited: 'oklch(0.52 0.09 125)',
74:     warning: 'oklch(0.52 0.14 42)',
139:     level: 'required',
140:     use: 'label over the tertiary end of a gradient fill',
141:   },
142:   ...['focusRing', 'indicator'].flatMap((foreground) =>
143:     canvases.map((background) => ({
144:       foreground,
145:       background,
146:       // Non-text UI and state indicators (WCAG 1.4.11).
147:       minimum: 3,
148:       level: 'required',
149:       use: `${foreground} (focus ring, or a checked or selected mark) on ${background}`,
201:     use: `switch off-track on ${canvas}`,
202:   })),
203:   {
204:     foreground: 'textOnIndicator',
205:     background: 'neutral.600',
206:     backgroundByTheme: { dark: 'neutral.600', light: 'neutral.300' },
207:     minimum: 3,
273:     use: `gradient Heading end stop on ${background}, large text`,
274:   })),
275:   {
276:     foreground: 'textOnIndicator',
277:     background: 'indicator',
278:     minimum: 3,
279:     level: 'required',
```

Changes to `packages/tokens/theme/contrast.mjs` in this pull request:

```
---new_hunk---  (lines added or changed: 32-40)
29:     text: '{neutral.50}',
30:     muted: '{neutral.300}',
31:     surface: '{neutral.800}',
32:     border: '{neutral.700}',
33:     borderControl: '{neutral.500}',
34:     surfaceRaised: '{neutral.800}',
35:     surfaceHover: '{neutral.800}',
36:     fillNeutral: '{neutral.800}',
37:     fillNeutralHover: '{neutral.700}',
38:     textOnNeutral: '{neutral.50}',
39:     textOnBrand: '{neutral.900}',
40:     backdrop: 'oklch(0 0 0 / 0.55)',
41:     danger: 'oklch(0.76 0.16 25)',
42:     accent: 'oklch(0.86 0.12 125)',
43:     link: '{primary}',

---old_hunk---
    text: '{neutral.50}',
    muted: '{neutral.300}',
    surface: '{neutral.800}',
    border: '{neutral.200}',
    danger: 'oklch(0.76 0.16 25)',
    accent: 'oklch(0.86 0.12 125)',
    link: '{primary}',

---new_hunk---  (lines added or changed: 49-50)
46:     textOnIndicator: '{neutral.900}',
47:     linkHover: 'oklch(0.78 0.13 78)',
48:     linkVisited: 'oklch(0.72 0.12 125)',
49:     warning: 'oklch(0.74 0.16 42)',
50:     success: 'oklch(0.71 0.14 165)',
51:     info: 'oklch(0.72 0.12 250)',
52:   },
53:   /** Only what `[data-theme='light']` changes; the rest is inherited from dark. */

---old_hunk---
    textOnIndicator: '{neutral.900}',
    linkHover: 'oklch(0.78 0.13 78)',
    linkVisited: 'oklch(0.72 0.12 125)',
    warning: 'oklch(0.72 0.16 42)',
    success: 'oklch(0.68 0.14 165)',
    info: 'oklch(0.72 0.12 250)',
  },
  /** Only what `[data-theme='light']` changes; the rest is inherited from dark. */

---new_hunk---  (lines added or changed: 59-65)
56:     text: '{neutral.900}',
57:     muted: 'oklch(0.53 0.014 62)',
58:     surface: '{white}',
59:     border: '{neutral.200}',
60:     borderControl: '{neutral.600}',
61:     surfaceRaised: '{white}',
62:     surfaceHover: '{neutral.100}',
63:     fillNeutral: '{neutral.200}',
64:     fillNeutralHover: '{neutral.300}',
65:     textOnNeutral: '{neutral.900}',
66:     danger: 'oklch(0.48 0.20 25)',
67:     accent: 'oklch(0.38 0.14 125)',
68:     link: 'oklch(0.54 0.12 70)',

---old_hunk---
    text: '{neutral.900}',
    muted: 'oklch(0.53 0.014 62)',
    surface: '{white}',
    danger: 'oklch(0.48 0.20 25)',
    accent: 'oklch(0.38 0.14 125)',
    link: 'oklch(0.54 0.12 70)',

---new_hunk---  (lines added or changed: 87-100, 103-120)
84: // keep each one tracked instead of frozen: scripts/check-tokens.mjs fails the build once the
85: // package reaches `until`, or once the pair passes and should be `required`.
86: export const contrastPairs = [
87:   ...[
88:     'text',
89:     'muted',
90:     'link',
91:     'linkHover',
92:     'linkVisited',
93:     'danger',
94:     'accent',
95:     'warning',
96:     'success',
97:   ].flatMap((foreground) =>
98:     canvases.map((background) => ({
99:       foreground,
100:       background,
101:       minimum: text,
102:       level: 'required',
103:       use: `${foreground} text on ${background}`,
104:     })),
105:   ),
106:   {
107:     foreground: 'info',
108:     background: 'background',
109:     minimum: text,
110:     level: 'required',
111:     use: 'info text and icons on background',
112:   },
113:   {
114:     foreground: 'info',
115:     background: 'surface',
116:     // Non-text: a status icon or border on a surface-filled notice (WCAG 1.4.11).
117:     minimum: 3,
118:     level: 'required',
119:     use: 'info icon and border on surface',
120:   },
121:   ...['success', 'warning', 'danger', 'info'].map((status) => ({
122:     foreground: 'background',
123:     background: status,

---old_hunk---
// keep each one tracked instead of frozen: scripts/check-tokens.mjs fails the build once the
// package reaches `until`, or once the pair passes and should be `required`.
export const contrastPairs = [
  ...['text', 'muted', 'link', 'linkHov
```

Current code, lines 152-192:

```
152:     );
153:     return { dark: darkFit, light: lightFit };
154:   };
155:   const link = onCanvas({ token: 'link', seed: primarySeed, label: 'Brand color 1' });
156:   onCanvas({
157:     token: 'linkVisited',
158:     seed: secondarySeed,
159:     label: seeds[1] ? 'Brand color 2' : 'The derived secondary',
160:   });
161:   onCanvas({
162:     token: 'accent',
163:     seed: secondarySeed,
164:     label: seeds[1] ? 'Brand color 2' : 'The derived secondary',
165:   });
166:   // The ring and the checked mark follow the brand, as link does; without this a purple brand would keep
167:   // Becket's amber ring in light. textOnIndicator needs 3:1 on indicator (contrast.mjs), and the fit gives it:
168:   // its ink is white in light, lighter than either canvas, and neutral.900 in dark, no lighter than either
169:   // canvas, so a mark at 3.1:1 on both canvases is at least 3.1:1 against its ink.
170:   if (onCanvas({ token: 'focusRing', seed: primarySeed, label: 'Brand color 1', goal: 3 })) {
171:     colors.indicator = colors.focusRing;
172:     note('indicator', 'Same as focusRing, so checked marks and the focus ring match.');
173:   }
174:   if (link) {
175:     // Hover moves away from the canvas, so it keeps (and gains) contrast.
176:     colors.linkHover = {
177:       dark: formatOklch(toGamut({ ...link.dark, L: Math.min(1, link.dark.L + 0.06) })),
178:       light: formatOklch(
179:         fitLightness({
180:           color: { ...link.light, L: Math.max(0, link.light.L - 0.08) },
181:           against: light,
182:           minimum: textTarget,
183:           direction: 'darker',
184:         }),
185:       ),
186:     };
187:     note('linkHover', 'The link color a step lighter on dark and a step darker on light.');
188:   }
189: 
190:   // These keep their Becket default unless it misses on the canvases or fills this theme makes; the
191:   // neutral ladder is unchanged, so usually only a pinned canvas moves them. Dark ink and marks get
192:   // lighter to gain contrast, light ones darker.
```

## T02  `packages/tokens/preset/theme-tokens.ts` line 117

Earlier comment: **Light neutral fill contradicts the guide's neutral chip rule**

`fillNeutral` / `textOnNeutral` are described (index.d.ts) as the Tag, Badge and Button neutral fill and its label, yet light resolves to `neutral.200` fill with `neutral.900` ink. `becket.mdc § Brand vs status colors` says neutral chips use `neutral.800` + `neutral.50` in both themes. Once MAV-363 points recipes at these tokens, neutral chips flip to a light chip in light theme while the guide (which reviewers and the becket-guides checker follow) still demands the dark chip, so either the tokens or the guide is wrong. The values were approved in MAV-351, so the guide section needs to change in the same pull request to keep the rule and the tokens consistent.

The author's last reply:

> Fixed in 2847623: rather than wait for MAV-363, the guide line now matches what ships today and what MAV-363 brings. Neutral chips take `fillNeutral` with `textOnNeutral` (dark `neutral.800` + `neutral.50`, light `neutral.200` + `neutral.900`), and the line adds that Badge, Tag and the neutral Button keep `neutral.800` + `neutral.50` in both themes until MAV-363 moves them onto those tokens.

Lines of `packages/tokens/theme/index.d.ts` the thread points to:

```
38:   /** Hovered row, menu item or outline Button. */
39:   surfaceHover?: BecketColorValue;
40:   /** Neutral Button, Tag and Badge fill. */
41:   fillNeutral?: BecketColorValue;
42:   /** Neutral Button fill on hover. */
43:   fillNeutralHover?: BecketColorValue;
44:   /** Label on `fillNeutral` and `fillNeutralHover`. */
45:   textOnNeutral?: BecketColorValue;
46:   /** Label on the primary, secondary and tertiary fills. */
47:   textOnBrand?: BecketColorValue;
48:   /** Dimmed layer behind a Dialog or Drawer; alpha is kept. */
174:   | 'textOnIndicator'
175:   | 'surfaceRaised'
176:   | 'surfaceHover'
177:   | 'fillNeutral'
178:   | 'fillNeutralHover'
179:   | 'textOnNeutral'
180:   | 'textOnBrand'
181:   | 'white'
182:   | `neutral.${'50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900'}`;
```

Changes to `packages/tokens/theme/index.d.ts` in this pull request:

```
---new_hunk---  (lines added or changed: 30-49)
27:   success?: BecketColorValue;
28:   /** Informational status, as in Badge and Tag `info`. */
29:   info?: BecketColorValue;
30:   /** Outline that shows where a control is: input, select, checkbox, radio, switch track. 3:1 on the canvases. */
31:   borderControl?: BecketColorValue;
32:   /** Focus ring around a focused control. 3:1 on the canvases. */
33:   focusRing?: BecketColorValue;
34:   /** Checked or selected mark: Checkbox, Radio, Switch track, Tabs underline. 3:1 on the canvases. */
35:   indicator?: BecketColorValue;
36:   /** Card fill raised above the canvas. */
37:   surfaceRaised?: BecketColorValue;
38:   /** Hovered row, menu item or outline Button. */
39:   surfaceHover?: BecketColorValue;
40:   /** Neutral Button, Tag and Badge fill. */
41:   fillNeutral?: BecketColorValue;
42:   /** Neutral Button fill on hover. */
43:   fillNeutralHover?: BecketColorValue;
44:   /** Label on `fillNeutral` and `fillNeutralHover`. */
45:   textOnNeutral?: BecketColorValue;
46:   /** Label on the primary, secondary and tertiary fills. */
47:   textOnBrand?: BecketColorValue;
48:   /** Dimmed layer behind a Dialog or Drawer; alpha is kept. */
49:   backdrop?: BecketColorValue;
50:   neutral?: Partial<
51:     Record<'50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900', string>
52:   >;

---old_hunk---
  success?: BecketColorValue;
  /** Informational status, as in Badge and Tag `info`. */
  info?: BecketColorValue;
  neutral?: Partial<
    Record<'50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900', string>
  >;

---new_hunk---  (lines added or changed: 171-180)
168:   | 'warning'
169:   | 'success'
170:   | 'info'
171:   | 'borderControl'
172:   | 'focusRing'
173:   | 'indicator'
174:   | 'textOnIndicator'
175:   | 'surfaceRaised'
176:   | 'surfaceHover'
177:   | 'fillNeutral'
178:   | 'fillNeutralHover'
179:   | 'textOnNeutral'
180:   | 'textOnBrand'
181:   | 'white'
182:   | `neutral.${'50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900'}`;
183: 

---old_hunk---
  | 'warning'
  | 'success'
  | 'info'
  | 'white'
  | `neutral.${'50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900'}`;

```

Lines of `.cursor-config/becket.mdc` the thread points to:

```
203: 
204: - Never point `danger` / `warning` / `success` at a brand color or alias.
205: - Never reuse a brand hue for status. If they sit too close, retune **status**, not brand.
206: - Filled brand surfaces (primary/secondary buttons, badges, tags) use `neutral.900` ink on the brand fill. Cream-on-yellow/sage fails WCAG 2.2 AA. Neutral chips take `fillNeutral` with `textOnNeutral` (`neutral.800` + `neutral.50` in dark, `neutral.200` + `neutral.900` in light); until MAV-363 moves the Badge, Tag and neutral Button recipes onto those tokens, they still use `neutral.800` + `neutral.50` in both themes. Never pair semantic `text` with a dark chip: light theme inverts `text` to dark.
207: 
208: ### Shared gradient border helper (Flex/Stack pattern)
209: 
```

Changes to `.cursor-config/becket.mdc` in this pull request:

```
---new_hunk---  (lines added or changed: 206)
203: 
204: - Never point `danger` / `warning` / `success` at a brand color or alias.
205: - Never reuse a brand hue for status. If they sit too close, retune **status**, not brand.
206: - Filled brand surfaces (primary/secondary buttons, badges, tags) use `neutral.900` ink on the brand fill. Cream-on-yellow/sage fails WCAG 2.2 AA. Neutral chips take `fillNeutral` with `textOnNeutral` (`neutral.800` + `neutral.50` in dark, `neutral.200` + `neutral.900` in light); until MAV-363 moves the Badge, Tag and neutral Button recipes onto those tokens, they still use `neutral.800` + `neutral.50` in both themes. Never pair semantic `text` with a dark chip: light theme inverts `text` to dark.
207: 
208: ### Shared gradient border helper (Flex/Stack pattern)
209: 

---old_hunk---

- Never point `danger` / `warning` / `success` at a brand color or alias.
- Never reuse a brand hue for status. If they sit too close, retune **status**, not brand.
- Filled brand surfaces (primary/secondary buttons, badges, tags) use `neutral.900` ink on the brand fill. Cream-on-yellow/sage fails WCAG 2.2 AA. Neutral chips use `neutral.800` + `neutral.50` in both themes (do not pair semantic `text` with a dark chip — light theme inverts `text` to dark).

### Shared gradient border helper (Flex/Stack pattern)

```

Current code, lines 97-137:

```
97:   fillNeutral: {
98:     value: {
99:       base: '{colors.neutral.800}',
100:       _dark: '{colors.neutral.800}',
101:       _light: '{colors.neutral.200}',
102:     },
103:   },
104:   fillNeutralHover: {
105:     value: {
106:       base: '{colors.neutral.700}',
107:       _dark: '{colors.neutral.700}',
108:       _light: '{colors.neutral.300}',
109:     },
110:   },
111:   textOnNeutral: {
112:     value: {
113:       base: '{colors.neutral.50}',
114:       _dark: '{colors.neutral.50}',
115:       _light: '{colors.neutral.900}',
116:     },
117:   },
118:   // The same in both themes: the brand fills don't change with the theme, so neither does their ink.
119:   textOnBrand: { value: '{colors.neutral.900}' },
120:   backdrop: { value: 'oklch(0 0 0 / 0.55)' },
121:   /**
122:    * Error text/borders. One red cannot pass 4.5:1 on both canvases — lighter on
123:    * dark, darker on light. Never alias a brand hue.
124:    */
125:   danger: {
126:     value: {
127:       base: 'oklch(0.76 0.16 25)',
128:       _dark: 'oklch(0.76 0.16 25)',
129:       _light: 'oklch(0.48 0.20 25)',
130:     },
131:   },
132:   /**
133:    * Status colors, like `danger`: text, icons and filled status chips (which put `background` ink
134:    * on them). Each passes 4.5:1 on `background` and `surface` in both themes, so dark uses a
135:    * lighter shade and light a darker one.
136:    * Warning is a lighter orange than combAmber, clear of brand gold.
137:    */
```
