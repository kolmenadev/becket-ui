#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';

import { createServer } from './createServer';

await createServer().connect(new StdioServerTransport());
