#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: { plan: { type: 'string' }, absent: { type: 'boolean' }, at: { type: 'string' } },
});
if (
  !values.plan ||
  Boolean(values.absent) === Boolean(values.at) ||
  !process.env.GITHUB_REPOSITORY ||
  !process.env.GITHUB_TOKEN
) {
  console.error(
    'usage: GITHUB_REPOSITORY=<owner/repo> GITHUB_TOKEN=<token> node scripts/release-tags.mjs --plan <publish-plan.json> (--absent | --at <sha>)',
  );
  process.exit(1);
}

// `changeset pack` writes this plan, and `changeset publish` tags every entry in it as `<name>@<version>`
// once the publish succeeds. A plan in another format fails here instead of planning no tags.
const plan = JSON.parse(readFileSync(values.plan, 'utf8'));
if (plan?.version !== 1 || !Array.isArray(plan.plan)) {
  console.error(`release tags: ${values.plan} is not a version 1 publish plan`);
  process.exit(1);
}

// changesets/action creates each tag through the API and only warns when the tag already exists, then
// attaches the GitHub Release to it (MAV-549). So the tags are checked before the publish (none may exist,
// except a re-run's own) and after it (each must point at the commit the run published). One request per tag.
const problems = (
  await Promise.all(
    plan.plan.flat().map(async (release) => {
      const tag = `${release.name}@${release.version}`;
      const response = await fetch(
        `${process.env.GITHUB_API_URL ?? 'https://api.github.com'}/repos/${process.env.GITHUB_REPOSITORY}/git/ref/tags/${tag.split('/').map(encodeURIComponent).join('/')}`,
        {
          headers: {
            accept: 'application/vnd.github+json',
            authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
          },
        },
      );
      if (response.status !== 200 && response.status !== 404) {
        return `can't read the tag ${tag}: HTTP ${response.status}`;
      }
      if (values.absent) {
        if (response.status === 404) return undefined;
        const { object } = await response.json();
        // A re-run of a job that failed part-way finds the tags its first attempt made on this commit, and the
        // ruleset blocks deleting them. Only then may a tag exist, and only one the action would have made.
        return Number(process.env.GITHUB_RUN_ATTEMPT) > 1 &&
          object.type === 'commit' &&
          object.sha === process.env.GITHUB_SHA
          ? undefined
          : `the tag ${tag} already exists, on ${object.type} ${object.sha}; publishing would attach its GitHub Release there`;
      }
      if (response.status === 404) return `the tag ${tag} was not created`;
      const { object } = await response.json();
      return object.type === 'commit' && object.sha === values.at
        ? undefined
        : `the tag ${tag} points at ${object.type} ${object.sha}, not at ${values.at}`;
    }),
  )
).filter(Boolean);

for (const problem of problems) console.error(`::error::${problem}`);
process.exit(problems.length > 0 ? 1 : 0);
