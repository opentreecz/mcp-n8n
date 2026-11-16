import { describe, it, expect } from 'vitest';
import { formatWorkflowSummary, formatExecutionSummary } from '../src/utils/formatters.js';
import { IN8nWorkflow, IN8nExecution } from '../src/types.js';

describe('Formatters', () => {
  it('should format workflow summary accurately', () => {
    const wf: IN8nWorkflow = {
      id: 'wf-123',
      name: 'Sample Workflow',
      active: true,
      nodes: [
        {
          name: 'Webhook',
          type: 'n8n-nodes-base.webhook',
          typeVersion: 1,
          position: [100, 200],
        },
        {
          name: 'Respond',
          type: 'n8n-nodes-base.respondToWebhook',
          typeVersion: 1,
          position: [300, 200],
        },
      ],
      connections: {},
      tags: [{ id: '1', name: 'Production' }],
      updatedAt: '2026-10-23T12:00:00Z',
    };

    const formatted = formatWorkflowSummary(wf);
    expect(formatted).toContain('Sample Workflow');
    expect(formatted).toContain('wf-123');
    expect(formatted).toContain('🟢 Active');
    expect(formatted).toContain('Production');
    expect(formatted).toContain('n8n-nodes-base.webhook');
  });

  it('should format execution summary with status and error', () => {
    const exec: IN8nExecution = {
      id: 'exec-999',
      finished: true,
      mode: 'webhook',
      status: 'error',
      startedAt: '2026-10-23T12:00:00Z',
      stoppedAt: '2026-10-23T12:00:02Z',
      workflowId: 'wf-123',
      workflowData: {
        id: 'wf-123',
        name: 'Sample Workflow',
      },
      data: {
        resultData: {
          error: {
            message: 'Connection timeout after 30000ms',
          },
        },
      },
    };

    const formatted = formatExecutionSummary(exec);
    expect(formatted).toContain('🔴 ERROR');
    expect(formatted).toContain('exec-999');
    expect(formatted).toContain('wf-123');
    expect(formatted).toContain('Connection timeout after 30000ms');
  });
});
