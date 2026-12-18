import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Example = { name: string; code: string };

export type Component = {
  name: string;
  file: string;
  exports: string[];
  hooks: string[];
  types: string[];
  group: string | null;
  storyTitle: string | null;
  client: boolean;
  runtime: 'none' | 'optional' | 'enhanced' | 'required' | null;
  summary: string | null;
  recipe: string | null;
  variants: Record<string, string[]> | null;
  dts: string;
  examples: Example[];
};

export type Catalog = {
  package: string;
  version: string;
  components: Component[];
  helpers: { file: string; exports: string[]; types: string[] }[];
};

export type ThemeToken = {
  token: string;
  cssVar: string;
  value: string;
  light?: string;
  deprecated?: string;
};
export type Theme = Record<string, ThemeToken[]>;

export type StyleValues = {
  gapValues: string[];
  textFontSizeValues: string[];
  textColorValues: string[];
};

// line and end are 1-based and inclusive: the rule plus the tables or code that belong to it.
export type GuideRule = {
  line: number;
  end: number;
  kind: 'becket' | 'house-style';
  id: string;
  isRestatement: boolean;
};

export type Data = {
  catalog: Catalog;
  theme: Theme;
  guidelines: string;
  rules: GuideRule[];
  styleValues: StyleValues;
};

export function loadData(dataDir = join(dirname(fileURLToPath(import.meta.url)), 'data')): Data {
  const read = (file: string) => readFileSync(join(dataDir, file), 'utf8');
  return {
    // JSON.parse returns any; scripts/build-data.mjs writes the file in this shape.
    catalog: JSON.parse(read('catalog.json')) as Catalog,
    // JSON.parse returns any; scripts/build-data.mjs writes the file in this shape.
    theme: JSON.parse(read('theme.json')) as Theme,
    guidelines: read('guidelines.md'),
    // JSON.parse returns any; scripts/build-data.mjs writes the file in this shape.
    rules: JSON.parse(read('rules.json')) as GuideRule[],
    // JSON.parse returns any; scripts/build-data.mjs writes the file in this shape.
    styleValues: JSON.parse(read('style-values.json')) as StyleValues,
  };
}
