import { IN8nWorkflow, IN8nExecution } from '../types.js';

export function formatJson(obj: any): string {
  return JSON.stringify(obj, null, 2);
}

export function formatWorkflowSummary(workflow: IN8nWorkflow): string {
  const nodeCount = workflow.nodes?.length ?? 0;
  const nodeTypes = Array.from(new Set(workflow.nodes?.map((n) => n.type) || [])).join(', ');
  const tagList = workflow.tags?.map((t) => (typeof t === 'string' ? t : t.name)).join(', ') || 'none';

  return `### Workflow: ${workflow.name} (ID: \`${workflow.id}\`)
- **Status:** ${workflow.active ? '🟢 Active' : '⚪ Inactive'}
- **Nodes (${nodeCount}):** ${nodeTypes || 'None'}
- **Tags:** ${tagList}
- **Updated At:** ${workflow.updatedAt || 'Unknown'}
- **Created At:** ${workflow.createdAt || 'Unknown'}`;
}

export function formatExecutionSummary(execution: IN8nExecution): string {
  const statusEmoji =
    execution.status === 'success'
      ? '🟢'
      : execution.status === 'error'
      ? '🔴'
      : execution.status === 'waiting'
      ? '🟡'
      : '⚪';

  let errorDetails = '';
  if (execution.data?.resultData?.error) {
    const err = execution.data.resultData.error;
    errorDetails = `\n**Error:** ${err.message || err.description || 'Unknown execution error'}\n`;
  }

  return `### Execution \`${execution.id}\`
- **Status:** ${statusEmoji} ${execution.status.toUpperCase()}
- **Workflow ID:** \`${execution.workflowId}\`${execution.workflowData?.name ? ` (${execution.workflowData.name})` : ''}
- **Mode:** ${execution.mode}
- **Started At:** ${execution.startedAt}
- **Stopped At:** ${execution.stoppedAt || 'Running/Pending'}${errorDetails}`;
}
