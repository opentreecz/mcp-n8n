import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { N8nApiClient } from '../client.js';
import { formatJson } from '../utils/formatters.js';

export function registerCredentialTools(server: McpServer, client: N8nApiClient) {
  server.tool(
    'n8n_get_credential_schema',
    'Get the schema, required fields, and properties for an n8n credential type (e.g. openAiApi, githubApi, slackApi, postgres).',
    {
      credentialTypeName: z
        .string()
        .min(1)
        .describe('The type name of the credential (e.g., "openAiApi", "githubApi", "slackApi", "httpHeaderAuth")'),
    },
    async ({ credentialTypeName }) => {
      try {
        const schema = await client.getCredentialSchema(credentialTypeName);
        return {
          content: [
            {
              type: 'text',
              text: `### Credential Schema: ${schema.displayName || credentialTypeName} (\`${schema.name || credentialTypeName}\`)\n\n\`\`\`json\n${formatJson(schema)}\n\`\`\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: `Failed to get credential schema for '${credentialTypeName}': ${err.message}`,
            },
          ],
        };
      }
    }
  );
}
