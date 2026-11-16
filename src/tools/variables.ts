import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { N8nApiClient } from '../client.js';

export function registerVariableTools(server: McpServer, client: N8nApiClient) {
  // 1. List Variables
  server.tool(
    'n8n_list_variables',
    'List all global environment variables configured in n8n.',
    async () => {
      try {
        const response = await client.listVariables();
        const vars = response.data || [];
        const lines =
          vars.map((v) => `- **${v.key}**: \`${v.value}\` (ID: \`${v.id}\`, Type: ${v.type || 'string'})`).join('\n') ||
          'No variables found.';

        return {
          content: [
            {
              type: 'text',
              text: `### Variables (${vars.length})\n\n${lines}`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to list variables: ${err.message}` }],
        };
      }
    }
  );

  // 2. Create Variable
  server.tool(
    'n8n_create_variable',
    'Create a new global environment variable in n8n.',
    {
      key: z.string().min(1).describe('The key/name of the variable'),
      value: z.string().describe('The value of the variable'),
      type: z.enum(['string']).optional().describe('The variable type (default: string)'),
    },
    async ({ key, value, type = 'string' }) => {
      try {
        const variable = await client.createVariable(key, value, type);
        return {
          content: [
            {
              type: 'text',
              text: `🔐 Created variable **${variable.key}** (ID: \`${variable.id}\`).`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to create variable '${key}': ${err.message}` }],
        };
      }
    }
  );

  // 3. Delete Variable
  server.tool(
    'n8n_delete_variable',
    'Delete a global environment variable from n8n by its ID.',
    {
      id: z.string().min(1).describe('The ID of the variable to delete'),
    },
    async ({ id }) => {
      try {
        const res = await client.deleteVariable(id);
        return {
          content: [
            {
              type: 'text',
              text: `🗑️ Variable \`${res.id}\` deleted successfully.`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to delete variable '${id}': ${err.message}` }],
        };
      }
    }
  );
}
