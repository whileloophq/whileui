#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadAgentClient, loadCatalog } from './catalog.js';
import { createServer } from './server.js';

// MCP clients start the server in the project root, which is where WhileUI is installed.
const projectDir = process.cwd();
const server = createServer(loadCatalog(projectDir), () => loadAgentClient(projectDir));
await server.connect(new StdioServerTransport());
