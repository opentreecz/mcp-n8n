import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { N8nApiClient } from '../client.js';
import { formatJson, formatWorkflowSummary } from '../utils/formatters.js';

function parseJsonField<T = any>(val: any, fieldName: string): T {
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch (e: any) {
      throw new Error(`Invalid JSON provided for '${fieldName}': ${e.message}`);
    }
  }
  return val;
}

export function registerWorkflowTools(server: McpServer, client: N8nApiClient) {
  // 1. List Workflows
  server.tool(
    'n8n_list_workflows',
    'List workflows from n8n with optional filters for name, tags, and active status.',
    {
      limit: z.number().int().min(1).max(250).optional().describe('Maximum number of workflows to return (default 100, max 250)'),
      cursor: z.string().optional().describe('Pagination cursor for the next page'),
      tags: z.string().optional().describe('Filter by tag name or comma-separated tag names'),
      active: z.boolean().optional().describe('Filter by active (true) or inactive (false) status'),
      name: z.string().optional().describe('Filter workflows by name (substring match)'),
    },
    async (args) => {
      try {
        const response = await client.listWorkflows(args);
        const count = response.data?.length ?? 0;
        const summary = response.data?.map(formatWorkflowSummary).join('\n\n---\n\n') || 'No workflows found.';

        const nextCursorNotice = response.nextCursor
          ? `\n\n*Next cursor for pagination:* \`${response.nextCursor}\``
          : '';

        return {
          content: [
            {
              type: 'text',
              text: `Found ${count} workflow(s):\n\n${summary}${nextCursorNotice}`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to list workflows: ${err.message}` }],
        };
      }
    }
  );

  // 2. Get Workflow
  server.tool(
    'n8n_get_workflow',
    'Retrieve full details of a specific n8n workflow by its ID.',
    {
      id: z.string().min(1).describe('The ID of the workflow to retrieve'),
      summaryOnly: z.boolean().optional().describe('If true, returns a concise summary of nodes and settings instead of full JSON'),
    },
    async ({ id, summaryOnly }) => {
      try {
        const workflow = await client.getWorkflow(id);
        if (summaryOnly) {
          const summary = formatWorkflowSummary(workflow);
          const nodeDetails = workflow.nodes?.map(
            (n) => `- **${n.name}** (\`${n.type}\` v${n.typeVersion})${n.disabled ? ' [DISABLED]' : ''}`
          ).join('\n') || 'No nodes.';

          return {
            content: [
              {
                type: 'text',
                text: `${summary}\n\n**Nodes List:**\n${nodeDetails}`,
              },
            ],
          };
        }

        return {
          content: [
            {
              type: 'text',
              text: formatJson(workflow),
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to get workflow '${id}': ${err.message}` }],
        };
      }
    }
  );

  // 3. Create Workflow
  server.tool(
    'n8n_create_workflow',
    'Create a new workflow in n8n. Nodes and connections can be passed as JSON objects or serialized JSON strings.',
    {
      name: z.string().min(1).describe('Name of the workflow'),
      nodes: z.any().describe('Array of workflow nodes (or JSON string representing the array)'),
      connections: z.any().describe('Workflow connections map (or JSON string representing connections)'),
      settings: z.any().optional().describe('Workflow execution and save settings (optional object or JSON string)'),
      tags: z.array(z.string()).optional().describe('Array of tag names or IDs to associate with this workflow'),
      pinData: z.any().optional().describe('Pinned test data for nodes (optional object or JSON string)'),
    },
    async (args) => {
      try {
        const nodes = parseJsonField(args.nodes, 'nodes');
        const connections = parseJsonField(args.connections, 'connections');
        const settings = args.settings ? parseJsonField(args.settings, 'settings') : undefined;
        const pinData = args.pinData ? parseJsonField(args.pinData, 'pinData') : undefined;

        if (!Array.isArray(nodes)) {
          throw new Error("'nodes' must be an array of node objects.");
        }
        if (typeof connections !== 'object' || connections === null || Array.isArray(connections)) {
          throw new Error("'connections' must be a valid connections dictionary.");
        }

        const created = await client.createWorkflow({
          name: args.name,
          nodes,
          connections,
          settings,
          tags: args.tags?.map((t) => ({ id: t })),
          pinData,
        });

        return {
          content: [
            {
              type: 'text',
              text: `✅ Workflow created successfully!\n\n${formatWorkflowSummary(created)}\n\n**Workflow ID:** \`${created.id}\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to create workflow: ${err.message}` }],
        };
      }
    }
  );

  // 4. Update Workflow
  server.tool(
    'n8n_update_workflow',
    'Update an existing n8n workflow by ID. Any provided fields (name, nodes, connections, settings, tags) will be updated.',
    {
      id: z.string().min(1).describe('The ID of the workflow to update'),
      name: z.string().optional().describe('New name for the workflow'),
      nodes: z.any().optional().describe('Updated array of workflow nodes (object array or JSON string)'),
      connections: z.any().optional().describe('Updated connections object (or JSON string)'),
      settings: z.any().optional().describe('Updated settings object (or JSON string)'),
      tags: z.array(z.string()).optional().describe('Updated array of tag IDs or names'),
      pinData: z.any().optional().describe('Updated pinned test data (object or JSON string)'),
    },
    async (args) => {
      try {
        const updatePayload: Record<string, any> = {};
        if (args.name !== undefined) updatePayload.name = args.name;
        if (args.nodes !== undefined) {
          const parsedNodes = parseJsonField(args.nodes, 'nodes');
          if (!Array.isArray(parsedNodes)) throw new Error("'nodes' must be an array.");
          updatePayload.nodes = parsedNodes;
        }
        if (args.connections !== undefined) {
          const parsedConn = parseJsonField(args.connections, 'connections');
          updatePayload.connections = parsedConn;
        }
        if (args.settings !== undefined) {
          updatePayload.settings = parseJsonField(args.settings, 'settings');
        }
        if (args.tags !== undefined) {
          updatePayload.tags = args.tags.map((t) => ({ id: t }));
        }
        if (args.pinData !== undefined) {
          updatePayload.pinData = parseJsonField(args.pinData, 'pinData');
        }

        const updated = await client.updateWorkflow(args.id, updatePayload);

        return {
          content: [
            {
              type: 'text',
              text: `✅ Workflow updated successfully!\n\n${formatWorkflowSummary(updated)}`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to update workflow '${args.id}': ${err.message}` }],
        };
      }
    }
  );

  // 5. Delete Workflow
  server.tool(
    'n8n_delete_workflow',
    'Delete a workflow from n8n by its ID.',
    {
      id: z.string().min(1).describe('The ID of the workflow to delete'),
    },
    async ({ id }) => {
      try {
        const res = await client.deleteWorkflow(id);
        return {
          content: [
            {
              type: 'text',
              text: `🗑️ Workflow \`${res.id}\` deleted successfully.`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to delete workflow '${id}': ${err.message}` }],
        };
      }
    }
  );

  // 6. Activate Workflow
  server.tool(
    'n8n_activate_workflow',
    'Activate an n8n workflow by ID (enables triggers like webhooks, cron schedules, etc.).',
    {
      id: z.string().min(1).describe('The ID of the workflow to activate'),
    },
    async ({ id }) => {
      try {
        const res = await client.activateWorkflow(id);
        return {
          content: [
            {
              type: 'text',
              text: `🟢 Workflow '${res.name}' (\`${res.id}\`) is now ACTIVE.`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to activate workflow '${id}': ${err.message}` }],
        };
      }
    }
  );

  // 7. Deactivate Workflow
  server.tool(
    'n8n_deactivate_workflow',
    'Deactivate an n8n workflow by ID (disables triggers).',
    {
      id: z.string().min(1).describe('The ID of the workflow to deactivate'),
    },
    async ({ id }) => {
      try {
        const res = await client.deactivateWorkflow(id);
        return {
          content: [
            {
              type: 'text',
              text: `⚪ Workflow '${res.name}' (\`${res.id}\`) is now INACTIVE.`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to deactivate workflow '${id}': ${err.message}` }],
        };
      }
    }
  );
}
