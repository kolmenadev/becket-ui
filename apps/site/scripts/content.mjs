// An empty variant counts as not written yet, so `rc1` can never blank out a block.
export function selectRelease(variants, release) {
  return variants[release] || variants['pre-rc'];
}

// Content is split by `<!-- block key -->` lines; `<!-- block key rc1 -->` holds the text of another
// release. Text above the first marker is the block `body`.
export function selectBlocks(text, release) {
  // `split` keeps the two captured names, so after the leading text the parts come in threes.
  const [lead, ...parts] = text.split(/^<!-- block ([\w-]+)(?: ([\w-]+))? -->$/m);
  // style-check keep: filled by the loop below, then read once every variant is known.
  const blocks = new Map();
  for (const [key, variant = 'pre-rc', markdown] of [
    ...(lead.trim() ? [['body', undefined, lead]] : []),
    ...Array.from({ length: parts.length / 3 }, (_, index) =>
      parts.slice(index * 3, index * 3 + 3),
    ),
  ]) {
    if (!['pre-rc', 'rc1'].includes(variant)) {
      throw new Error(`Block "${key}" names an unknown release: ${variant}`);
    }
    if (blocks.get(key)?.[variant] !== undefined) {
      throw new Error(`Block "${key}" has its ${variant} text twice`);
    }
    if (markdown.includes('<!-- block')) {
      throw new Error(`Block "${key}" holds a block marker that can't be read`);
    }
    blocks.set(key, {
      ...blocks.get(key),
      // Notes to the maintainer stay in the content files and never reach a reader.
      [variant]: markdown.replace(/<!-- TODO\(miguel\)[\s\S]*?-->/g, '').trim(),
    });
  }
  return [...blocks].map(([key, variants]) => {
    if (!variants['pre-rc']) throw new Error(`Block "${key}" has no pre-rc text to fall back to`);
    return { key, markdown: selectRelease(variants, release) };
  });
}

// Only `{{name}}` is a placeholder, so JSX such as `columns={{ base: 1 }}` in a code sample is left alone.
export function fill(text, values) {
  return text.replace(/\{\{(\w+)\}\}/g, (placeholder, name) => {
    if (!['string', 'number'].includes(typeof values[name])) {
      throw new Error(`No value for ${placeholder}`);
    }
    return String(values[name]);
  });
}
