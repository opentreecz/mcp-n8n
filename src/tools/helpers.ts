import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { N8nApiClient } from '../client.js';
import { IN8nNode, IN8nConnections } from '../types.js';
import { formatJson } from '../utils/formatters.js';

export function registerHelperTools(server: McpServer, client: N8nApiClient) {
  // 1. Search workflows by node type
  server.tool(
    'n8n_search_workflows_by_node_type',
    'Search all accessible workflows for nodes of a specific type (e.g. "webhook", "httpRequest", "openAi", "code").',
    {
      nodeTypeQuery: z
        .string()
        .min(1)
        .describe('Node type substring to search for (e.g. "webhook", "httpRequest", "email", "openAi")'),
      limit: z
        .number()
        .int()
        .min(1)
        .max(250)
        .optional()
        .describe('Max number of workflows to inspect (default 100)'),
    },
    async ({ nodeTypeQuery, limit = 100 }) => {
      try {
        const workflowsResponse = await client.listWorkflows({ limit });
        const workflows = workflowsResponse.data || [];
        const lowerQuery = nodeTypeQuery.toLowerCase();

        const matches: Array<{
          id: string;
          name: string;
          active: boolean;
          matchingNodes: Array<{ name: string; type: string }>;
        }> = [];

        for (const wf of workflows) {
          // If listWorkflows doesn't return nodes, we can fetch individual workflow
          let nodes = wf.nodes;
          if (!nodes || nodes.length === 0) {
            try {
              const fullWf = await client.getWorkflow(wf.id);
              nodes = fullWf.nodes || [];
            } catch {
              continue;
            }
          }

          const matchedNodes = nodes.filter((n) =>
            n.type.toLowerCase().includes(lowerQuery)
          );

          if (matchedNodes.length > 0) {
            matches.push({
              id: wf.id,
              name: wf.name,
              active: wf.active,
              matchingNodes: matchedNodes.map((n) => ({
                name: n.name,
                type: n.type,
              })),
            });
          }
        }

        if (matches.length === 0) {
          return {
            content: [
              {
                type: 'text',
                text: `No workflows found containing nodes matching '${nodeTypeQuery}'.`,
              },
            ],
          };
        }

        const lines = matches.map((m) => {
          const nodesStr = m.matchingNodes
            .map((n) => `  - **${n.name}** (\`${n.type}\`)`)
            .join('\n');
          return `### Workflow: ${m.name} (ID: \`${m.id}\`) [${m.active ? '🟢 Active' : '⚪ Inactive'}]\n${nodesStr}`;
        });

        return {
          content: [
            {
              type: 'text',
              text: `Found ${matches.length} workflow(s) with nodes matching '${nodeTypeQuery}':\n\n${lines.join('\n\n')}`,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Search failed: ${err.message}` }],
        };
      }
    }
  );

  // 2. Validate workflow JSON
  server.tool(
    'n8n_validate_workflow_json',
    'Statically validate workflow JSON structure (nodes, connections, unique names, positions) before deploying to n8n.',
    {
      workflow: z
        .any()
        .describe('Workflow JSON object or serialized JSON string to validate'),
    },
    async ({ workflow }) => {
      try {
        let wf = workflow;
        if (typeof wf === 'string') {
          try {
            wf = JSON.parse(wf);
          } catch (e: any) {
            return {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: `❌ Invalid JSON string: ${e.message}`,
                },
              ],
            };
          }
        }

        const errors: string[] = [];
        const warnings: string[] = [];

        if (!wf || typeof wf !== 'object') {
          return {
            isError: true,
            content: [{ type: 'text', text: '❌ Workflow must be a JSON object.' }],
          };
        }

        if (!wf.name || typeof wf.name !== 'string') {
          errors.push("Missing or invalid 'name' property (must be a non-empty string).");
        }

        if (!Array.isArray(wf.nodes)) {
          errors.push("Missing or invalid 'nodes' property (must be an array).");
        } else {
          if (wf.nodes.length === 0) {
            warnings.push("Workflow has 0 nodes; it will be empty.");
          }

          const nodeNames = new Set<string>();
          for (let i = 0; i < wf.nodes.length; i++) {
            const node: IN8nNode = wf.nodes[i];
            if (!node.name || typeof node.name !== 'string') {
              errors.push(`Node at index ${i} is missing a valid 'name'.`);
            } else {
              if (nodeNames.has(node.name)) {
                errors.push(`Duplicate node name '${node.name}'. All node names must be unique.`);
              }
              nodeNames.add(node.name);
            }

            if (!node.type || typeof node.type !== 'string') {
              errors.push(`Node '${node.name || i}' is missing a valid 'type'.`);
            }

            if (typeof node.typeVersion !== 'number') {
              warnings.push(`Node '${node.name || i}' is missing 'typeVersion' (recommended).`);
            }

            if (!Array.isArray(node.position) || node.position.length < 2) {
              warnings.push(`Node '${node.name || i}' should have [x, y] coordinates in 'position'.`);
            }
          }

          if (wf.connections && typeof wf.connections === 'object') {
            const connections: IN8nConnections = wf.connections;
            for (const [sourceNode, connGroup] of Object.entries(connections)) {
              if (!nodeNames.has(sourceNode)) {
                errors.push(`Connection source '${sourceNode}' does not exist in nodes array.`);
              }

              for (const [connType, outputList] of Object.entries(connGroup)) {
                if (Array.isArray(outputList)) {
                  for (const targetList of outputList) {
                    if (Array.isArray(targetList)) {
                      for (const target of targetList) {
                        if (!nodeNames.has(target.node)) {
                          errors.push(
                            `Connection destination '${target.node}' from source '${sourceNode}' does not exist in nodes array.`
                          );
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }

        const isValid = errors.length === 0;
        const statusEmoji = isValid ? '✅' : '❌';

        let outputText = `${statusEmoji} **Workflow Validation Result:** ${isValid ? 'PASSED' : 'FAILED'}\n`;
        if (errors.length > 0) {
          outputText += `\n**Errors (${errors.length}):**\n` + errors.map((e) => `- ❌ ${e}`).join('\n');
        }
        if (warnings.length > 0) {
          outputText += `\n\n**Warnings (${warnings.length}):**\n` + warnings.map((w) => `- ⚠️ ${w}`).join('\n');
        }
        if (isValid && warnings.length === 0) {
          outputText += '\nWorkflow structure is completely valid and ready to deploy.';
        }

        return {
          content: [{ type: 'text', text: outputText }],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Validation failed: ${err.message}` }],
        };
      }
    }
  );

  // 3. Trigger webhook
  server.tool(
    'n8n_trigger_webhook',
    'Send an HTTP request directly to an n8n webhook URL or relative path (e.g. "/webhook/my-trigger" or full URL) to test execution.',
    {
      pathOrUrl: z.string().min(1).describe('Relative path (e.g. "/webhook/test" or "/webhook-test/...") or full URL'),
      method: z.enum(['GET', 'POST', 'PUT', 'DELETE']).optional().describe('HTTP method (default: POST)'),
      payload: z.any().optional().describe('Request payload body (object or JSON string)'),
      headers: z.record(z.string(), z.string()).optional().describe('Optional custom HTTP request headers'),
    },
    async ({ pathOrUrl, method = 'POST', payload, headers }) => {
      try {
        let body = payload;
        if (typeof body === 'string') {
          try {
            body = JSON.parse(body);
          } catch {
            // Keep as string if not valid JSON
          }
        }

        const response = await client.triggerWebhook(pathOrUrl, method, body, headers);

        return {
          content: [
            {
              type: 'text',
              text: `### Webhook Response (${response.status} ${response.statusText})\n\n\`\`\`json\n${formatJson(response.data)}\n\`\`\``,
            },
          ],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Failed to trigger webhook: ${err.message}` }],
        };
      }
    }
  );
}
