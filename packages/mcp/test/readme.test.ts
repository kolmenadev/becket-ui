import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const readme = readFileSync(join(__dirname, '..', 'README.md'), 'utf8');

// An install snippet is a line that runs npx on the package or passes it as a JSON argument; prose
// names it in backticks. A pin older than package.json passes: the Version Packages PR bumps
// package.json and can't touch the README, whose pins move in a PR after the release.
function findPinProblems({ text, released }: { text: string; released: string }): string[] {
  return text.split('\n').flatMap((line, index) => {
    const snippet = /(?:npx\b.*|")@becket-ui\/mcp(?:@([^\s"'`]*))?(?=[\s"'`]|$)/.exec(line);
    if (!snippet) return [];
    if (!snippet[1]) return [`line ${index + 1}: no version`];
    if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(snippet[1]))
      return [`line ${index + 1}: ${snippet[1]} is not a version`];
    const [[pin, pinPrerelease], [core, prerelease]] = [snippet[1], released].map((version) =>
      version.split(/-(.+)/),
    );
    const order = pin.localeCompare(core, 'en', { numeric: true });
    if (
      order < 0 ||
      // On the same x.y.z, a release is newer than its own release candidates.
      (order === 0 &&
        (prerelease === undefined ||
          (pinPrerelease !== undefined &&
            pinPrerelease.localeCompare(prerelease, 'en', { numeric: true }) <= 0)))
    )
      return [];
    return [`line ${index + 1}: ${snippet[1]} is newer than ${released}`];
  });
}

describe('README install snippets', () => {
  it('pin a version no newer than package.json', () => {
    expect(
      findPinProblems({
        text: readme,
        released: JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8')).version,
      }),
    ).toEqual([]);
  });

  it('are all found: without their versions, every client is reported', () => {
    expect(
      findPinProblems({
        text: readme.replace(/(@becket-ui\/mcp)@\d[^\s"`]*/g, '$1'),
        released: '0.13.0',
      }),
    ).toHaveLength(4);
  });

  it.each([
    ['0.12.0', '0.13.0'],
    ['0.9.0', '0.13.0'],
    ['0.13.0', '0.13.0'],
    ['1.0.0-rc.1', '1.0.0'],
    ['1.0.0-rc.2', '1.0.0-rc.10'],
    ['0.13.0', '1.0.0-rc.1'],
  ])('may pin %s when package.json is %s', (pin, released) => {
    expect(
      findPinProblems({ text: `claude mcp add x -- npx -y @becket-ui/mcp@${pin}`, released }),
    ).toEqual([]);
  });

  it.each([
    ['a newer pin', '@0.14.0', '0.14.0 is newer than 0.13.0'],
    ['a newer pin with more digits', '@0.100.0', '0.100.0 is newer than 0.13.0'],
    ['a newer release candidate', '@0.14.0-rc.1', '0.14.0-rc.1 is newer than 0.13.0'],
    ['a dist-tag', '@latest', 'latest is not a version'],
    ['a range', '@^0.13.0', '^0.13.0 is not a version'],
    ['an empty pin', '@', 'no version'],
    ['no pin', '', 'no version'],
  ])('reject %s and name the line, in a command and in JSON', (_, pin, problem) => {
    expect(
      findPinProblems({
        text: `Install:\nnpx -y @becket-ui/mcp${pin}\n"args": ["-y", "@becket-ui/mcp${pin}"]`,
        released: '0.13.0',
      }),
    ).toEqual([`line 2: ${problem}`, `line 3: ${problem}`]);
  });

  it('reject a release pinned while package.json is on its release candidate', () => {
    expect(
      findPinProblems({ text: 'npx -y @becket-ui/mcp@1.0.0', released: '1.0.0-rc.1' }),
    ).toEqual(['line 1: 1.0.0 is newer than 1.0.0-rc.1']);
  });
});
