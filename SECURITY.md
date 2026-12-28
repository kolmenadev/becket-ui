# Security policy

Becket UI is pre-1.0. Security fixes are released for the latest minor of the fixed group (`@becket-ui/react`, `@becket-ui/tokens` and `@becket-ui/mcp` share one version); upgrade to the newest release to receive them.

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub's **Report a vulnerability** button on the Security tab of [kolmenadev/becket-ui](https://github.com/kolmenadev/becket-ui/security), not through public issues. We aim to acknowledge reports within 5 working days and to agree a disclosure date with you, normally within 90 days.

Good-faith research on your own installations is welcome; do not test against systems you do not own.

## Provenance

Every version from `@becket-ui/react` 0.1.2, `@becket-ui/tokens` 0.1.2 and `@becket-ui/mcp` 0.5.0 on is published from GitHub Actions with npm trusted publishing and carries SLSA provenance. Earlier versions have none, so a version without provenance from that point on was not published by this repo. You can check it with `npm audit signatures`.

Since 2026-12-28 the three packages accept no access tokens: npm's publishing access is set to "Require two-factor authentication and disallow tokens", so a leaked token can't publish a version.
