import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { N8nApiClient } from '../client.js';

export function registerTagTools(server: McpServer, client: N8nApiClient) {
  // 1. List Tags
  server.tool(
    'n8n_list_tags',
    'List all tags configured in n8n for organizing workflows.',
    {
      limit: z.number().int().min(1).max(250).optional().describe('Maximum number of tags to return'),
      cursor: z.string().optional().describe('Pagination cursor'),
    },
    async (args) => {
      try {
        const response = await client.listTags(args);
        const tags = response.data || [];
        const tagLines = tags.map((t) => `- **${t.name}** (ID: \`${t.id}\`)`).join('\n') || 'No tags found.';

        return {
          content: [
            {
              type: 'text',
              text: `### Tags (${tags.length})\n\n${tagLines}`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to list tags: ${err.message}` }],
        };
      }
    }
  );

  // 2. Create Tag
  server.tool(
    'n8n_create_tag',
    'Create a new tag in n8n.',
    {
      name: z.string().min(1).describe('The name of the tag to create'),
    },
    async ({ name }) => {
      try {
        const tag = await client.createTag(name);
        return {
          content: [
            {
              type: 'text',
              text: `🏷️ Created tag **${tag.name}** (ID: \`${tag.id}\`).`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to create tag '${name}': ${err.message}` }],
        };
      }
    }
  );

  // 3. Get Tag
  server.tool(
    'n8n_get_tag',
    'Retrieve details of a tag by its ID.',
    {
      id: z.string().min(1).describe('The ID of the tag'),
    },
    async ({ id }) => {
      try {
        const tag = await client.getTag(id);
        return {
          content: [
            {
              type: 'text',
              text: `🏷️ Tag: **${tag.name}**\n- **ID:** \`${tag.id}\`\n- **Created At:** ${tag.createdAt || 'Unknown'}\n- **Updated At:** ${tag.updatedAt || 'Unknown'}`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to get tag '${id}': ${err.message}` }],
        };
      }
    }
  );

  // 4. Update Tag
  server.tool(
    'n8n_update_tag',
    'Update the name of an existing tag by ID.',
    {
      id: z.string().min(1).describe('The ID of the tag to update'),
      name: z.string().min(1).describe('The new name for the tag'),
    },
    async ({ id, name }) => {
      try {
        const tag = await client.updateTag(id, name);
        return {
          content: [
            {
              type: 'text',
              text: `🏷️ Updated tag \`${tag.id}\` to **${tag.name}**.`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to update tag '${id}': ${err.message}` }],
        };
      }
    }
  );

  // 5. Delete Tag
  server.tool(
    'n8n_delete_tag',
    'Delete a tag from n8n by its ID.',
    {
      id: z.string().min(1).describe('The ID of the tag to delete'),
    },
    async ({ id }) => {
      try {
        const res = await client.deleteTag(id);
        return {
          content: [
            {
              type: 'text',
              text: `🗑️ Tag \`${res.id}\` deleted successfully.`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to delete tag '${id}': ${err.message}` }],
        };
      }
    }
  );
}
