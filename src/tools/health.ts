import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { N8nApiClient } from '../client.js';

export function registerHealthTools(server: McpServer, client: N8nApiClient) {
  server.tool(
    'n8n_health_check',
    'Test connectivity and verify API credentials with the configured n8n instance.',
    async () => {
      try {
        const result = await client.healthCheck();
        return {
          content: [
            {
              type: 'text',
              text: `✅ Connection to n8n successful!\n\n- **Base URL:** ${result.baseUrl}\n- **Root URL:** ${result.rootUrl}\n- **Status:** Healthy\n- **Sample Workflows Accessible:** ${result.workflowCountSample > 0 ? 'Yes' : '0 workflows returned'}`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: `❌ Connection check failed: ${err.message}`,
            },
          ],
        };
      }
    }
  );
}
