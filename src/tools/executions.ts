import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { N8nApiClient } from '../client.js';
import { formatExecutionSummary, formatJson } from '../utils/formatters.js';

export function registerExecutionTools(server: McpServer, client: N8nApiClient) {
  // 1. List Executions
  server.tool(
    'n8n_list_executions',
    'List workflow execution logs with filters for status, workflow ID, and pagination.',
    {
      workflowId: z.string().optional().describe('Filter executions by workflow ID'),
      status: z.enum(['success', 'error', 'waiting']).optional().describe("Filter executions by status: 'success', 'error', or 'waiting'"),
      limit: z.number().int().min(1).max(250).optional().describe('Maximum number of executions to return (default 100)'),
      cursor: z.string().optional().describe('Pagination cursor for the next page'),
      includeData: z.boolean().optional().describe('Whether to include full execution data (default: false for faster response)'),
    },
    async (args) => {
      try {
        const response = await client.listExecutions(args);
        const count = response.data?.length ?? 0;
        const summary = response.data?.map(formatExecutionSummary).join('\n\n---\n\n') || 'No executions found.';

        const nextCursorNotice = response.nextCursor
          ? `\n\n*Next cursor for pagination:* \`${response.nextCursor}\``
          : '';

        return {
          content: [
            {
              type: 'text',
              text: `Found ${count} execution(s):\n\n${summary}${nextCursorNotice}`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to list executions: ${err.message}` }],
        };
      }
    }
  );

  // 2. Get Execution Details
  server.tool(
    'n8n_get_execution',
    'Retrieve details of a specific execution, including node run data or error traces.',
    {
      id: z.string().min(1).describe('The ID of the execution'),
      includeData: z.boolean().optional().describe('Include complete node run data and input/output payloads (default: true)'),
    },
    async ({ id, includeData = true }) => {
      try {
        const execution = await client.getExecution(id, includeData);
        const summary = formatExecutionSummary(execution);

        return {
          content: [
            {
              type: 'text',
              text: `${summary}\n\n**Full Execution Details:**\n\`\`\`json\n${formatJson(execution)}\n\`\`\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to get execution '${id}': ${err.message}` }],
        };
      }
    }
  );

  // 3. Delete Execution
  server.tool(
    'n8n_delete_execution',
    'Delete a specific execution log from n8n by ID.',
    {
      id: z.string().min(1).describe('The ID of the execution to delete'),
    },
    async ({ id }) => {
      try {
        const res = await client.deleteExecution(id);
        return {
          content: [
            {
              type: 'text',
              text: `🗑️ Execution \`${res.id}\` deleted successfully.`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to delete execution '${id}': ${err.message}` }],
        };
      }
    }
  );

  // 4. Retry Execution
  server.tool(
    'n8n_retry_execution',
    'Retry a failed workflow execution in n8n.',
    {
      id: z.string().min(1).describe('The ID of the failed execution to retry'),
      loadWorkflow: z.boolean().optional().describe('If true, reloads the current saved workflow definition rather than the snapshot from the original run'),
    },
    async ({ id, loadWorkflow = false }) => {
      try {
        const res = await client.retryExecution(id, loadWorkflow);
        return {
          content: [
            {
              type: 'text',
              text: `🔄 Retried execution \`${id}\`. New Execution ID: \`${res.executionId || 'queued'}\`.`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to retry execution '${id}': ${err.message}` }],
        };
      }
    }
  );
}
