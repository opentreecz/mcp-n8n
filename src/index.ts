#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadConfig } from './config.js';
import { N8nApiClient } from './client.js';
import { registerHealthTools } from './tools/health.js';
import { registerWorkflowTools } from './tools/workflows.js';
import { registerExecutionTools } from './tools/executions.js';
import { registerTagTools } from './tools/tags.js';
import { registerCredentialTools } from './tools/credentials.js';
import { registerVariableTools } from './tools/variables.js';
import { registerHelperTools } from './tools/helpers.js';

async function main() {
  const config = loadConfig();

  // Create MCP Server
  const server = new McpServer({
    name: 'mcp-n8n',
    version: '0.1.0',
  });

  // Verify API configuration
  let client: N8nApiClient;
  try {
    client = new N8nApiClient(config);
  } catch (err: any) {
    // If credentials are not supplied in env, print diagnostic to stderr (not stdout)
    console.error(`[mcp-n8n] Warning: ${err.message}`);
    console.error(
      '[mcp-n8n] Please ensure N8N_API_URL (or N8N_HOST) and N8N_API_KEY environment variables are set.'
    );

    // Initialize with dummy values so server can start and return actionable tool errors
    client = new N8nApiClient({
      baseUrl: config.baseUrl || 'https://localhost:5678/api/v1',
      rootUrl: config.rootUrl || 'https://localhost:5678',
      apiKey: config.apiKey || 'UNCONFIGURED',
      ignoreSslIssues: config.ignoreSslIssues,
      timeoutMs: config.timeoutMs,
    });
  }

  // Register all tools
  registerHealthTools(server, client);
  registerWorkflowTools(server, client);
  registerExecutionTools(server, client);
  registerTagTools(server, client);
  registerCredentialTools(server, client);
  registerVariableTools(server, client);
  registerHelperTools(server, client);

  // Connect stdio transport
  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error('[mcp-n8n] Server started successfully on stdio');
}

main().catch((error) => {
  console.error('[mcp-n8n] Fatal error running MCP server:', error);
  process.exit(1);
});
