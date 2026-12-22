#!/usr/bin/env node
// Becket's entry to its style check. The check itself is packages/cli (MAV-171); the Claude Code
// hook and `pnpm lint:style` call this path.
import '../../../../packages/cli/src/cli.mjs';
