import https from 'node:https';
import axios, { AxiosInstance, AxiosError } from 'axios';
import { N8nConfig } from './config.js';
import {
  IN8nWorkflow,
  IN8nExecution,
  IN8nTag,
  IN8nVariable,
  IN8nCredentialSchema,
  IN8nListResponse,
} from './types.js';

export class N8nApiClient {
  private client: AxiosInstance;
  public readonly config: N8nConfig;

  constructor(config: N8nConfig) {
    if (!config.baseUrl) {
      throw new Error(
        'n8n API URL is not configured. Please set N8N_API_URL or N8N_HOST.'
      );
    }
    if (!config.apiKey) {
      throw new Error(
        'n8n API Key is not configured. Please set N8N_API_KEY.'
      );
    }

    this.config = config;

    const httpsAgent = config.ignoreSslIssues
      ? new https.Agent({ rejectUnauthorized: false })
      : undefined;

    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeoutMs,
      httpsAgent,
      headers: {
        'X-N8N-API-KEY': config.apiKey,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Helper to format API errors into user-friendly diagnostic messages
   */
  private handleError(error: unknown, context: string): never {
    if (axios.isAxiosError(error)) {
      const axiosErr = error as AxiosError<any>;
      const status = axiosErr.response?.status;
      const respData = axiosErr.response?.data;
      const message =
        respData?.message ||
        respData?.error ||
        respData?.hint ||
        (typeof respData === 'string' ? respData : undefined) ||
        axiosErr.message;

      if (status === 401) {
        throw new Error(
          `[${context}] Authentication failed (401 Unauthorized): Invalid n8n API key or missing permissions.`
        );
      }
      if (status === 403) {
        throw new Error(
          `[${context}] Forbidden (403): Access denied. The API key lacks permission or this feature is not supported by your n8n license.`
        );
      }
      if (status === 404) {
        throw new Error(
          `[${context}] Not Found (404): The requested resource does not exist on ${this.config.baseUrl}.`
        );
      }
      if (axiosErr.code === 'ECONNREFUSED' || axiosErr.code === 'ENOTFOUND') {
        throw new Error(
          `[${context}] Network error (${axiosErr.code}): Cannot connect to n8n instance at ${this.config.baseUrl}. Ensure host is reachable.`
        );
      }
      if (axiosErr.code === 'DEPTH_ZERO_SELF_SIGNED_CERT' || axiosErr.message.includes('self-signed certificate')) {
        throw new Error(
          `[${context}] SSL Certificate error: Encountered self-signed certificate. Set N8N_IGNORE_SSL_ISSUES=true if using self-signed certificates.`
        );
      }

      throw new Error(`[${context}] n8n API error (${status || 'Unknown Status'}): ${message}`);
    }

    if (error instanceof Error) {
      throw new Error(`[${context}] ${error.message}`);
    }

    throw new Error(`[${context}] Unexpected error: ${String(error)}`);
  }

  // ---------------------------------------------------------------------------
  // Health & Diagnostics
  // ---------------------------------------------------------------------------

  async healthCheck(): Promise<{
    status: 'ok';
    baseUrl: string;
    rootUrl: string;
    workflowCountSample: number;
  }> {
    try {
      const res = await this.client.get<IN8nListResponse<IN8nWorkflow>>('/workflows', {
        params: { limit: 1 },
      });
      return {
        status: 'ok',
        baseUrl: this.config.baseUrl,
        rootUrl: this.config.rootUrl,
        workflowCountSample: res.data?.data?.length ?? 0,
      };
    } catch (err) {
      return this.handleError(err, 'HealthCheck');
    }
  }

  // ---------------------------------------------------------------------------
  // Workflows
  // ---------------------------------------------------------------------------

  async listWorkflows(params?: {
    limit?: number;
    cursor?: string;
    tags?: string;
    active?: boolean;
    name?: string;
  }): Promise<IN8nListResponse<IN8nWorkflow>> {
    try {
      const queryParams: Record<string, any> = {};
      if (params?.limit !== undefined) queryParams.limit = params.limit;
      if (params?.cursor) queryParams.cursor = params.cursor;
      if (params?.tags) queryParams.tags = params.tags;
      if (params?.active !== undefined) queryParams.active = params.active;
      if (params?.name) queryParams.name = params.name;

      const res = await this.client.get<IN8nListResponse<IN8nWorkflow>>('/workflows', {
        params: queryParams,
      });
      return res.data;
    } catch (err) {
      return this.handleError(err, 'ListWorkflows');
    }
  }

  async getWorkflow(id: string): Promise<IN8nWorkflow> {
    try {
      const res = await this.client.get<IN8nWorkflow>(`/workflows/${encodeURIComponent(id)}`);
      return res.data;
    } catch (err) {
      return this.handleError(err, `GetWorkflow(${id})`);
    }
  }

  async createWorkflow(workflow: {
    name: string;
    nodes: any[];
    connections: any;
    settings?: Record<string, any>;
    tags?: Array<string | { id: string }>;
    pinData?: Record<string, any>;
  }): Promise<IN8nWorkflow> {
    try {
      const payload: Record<string, any> = {
        name: workflow.name,
        nodes: workflow.nodes || [],
        connections: workflow.connections || {},
        settings: workflow.settings || {},
      };
      if (workflow.tags) payload.tags = workflow.tags;
      if (workflow.pinData) payload.pinData = workflow.pinData;

      const res = await this.client.post<IN8nWorkflow>('/workflows', payload);
      return res.data;
    } catch (err) {
      return this.handleError(err, `CreateWorkflow(${workflow.name})`);
    }
  }

  async updateWorkflow(
    id: string,
    workflow: {
      name?: string;
      nodes?: any[];
      connections?: any;
      settings?: Record<string, any>;
      tags?: Array<string | { id: string }>;
      pinData?: Record<string, any>;
    }
  ): Promise<IN8nWorkflow> {
    try {
      const res = await this.client.put<IN8nWorkflow>(
        `/workflows/${encodeURIComponent(id)}`,
        workflow
      );
      return res.data;
    } catch (err) {
      return this.handleError(err, `UpdateWorkflow(${id})`);
    }
  }

  async deleteWorkflow(id: string): Promise<{ success: boolean; id: string }> {
    try {
      await this.client.delete(`/workflows/${encodeURIComponent(id)}`);
      return { success: true, id };
    } catch (err) {
      return this.handleError(err, `DeleteWorkflow(${id})`);
    }
  }

  async activateWorkflow(id: string): Promise<IN8nWorkflow> {
    try {
      const res = await this.client.post<IN8nWorkflow>(
        `/workflows/${encodeURIComponent(id)}/activate`
      );
      return res.data;
    } catch (err) {
      return this.handleError(err, `ActivateWorkflow(${id})`);
    }
  }

  async deactivateWorkflow(id: string): Promise<IN8nWorkflow> {
    try {
      const res = await this.client.post<IN8nWorkflow>(
        `/workflows/${encodeURIComponent(id)}/deactivate`
      );
      return res.data;
    } catch (err) {
      return this.handleError(err, `DeactivateWorkflow(${id})`);
    }
  }

  // ---------------------------------------------------------------------------
  // Executions
  // ---------------------------------------------------------------------------

  async listExecutions(params?: {
    workflowId?: string;
    status?: string;
    limit?: number;
    cursor?: string;
    includeData?: boolean;
  }): Promise<IN8nListResponse<IN8nExecution>> {
    try {
      const queryParams: Record<string, any> = {};
      if (params?.workflowId) queryParams.workflowId = params.workflowId;
      if (params?.status) queryParams.status = params.status;
      if (params?.limit !== undefined) queryParams.limit = params.limit;
      if (params?.cursor) queryParams.cursor = params.cursor;
      if (params?.includeData !== undefined) queryParams.includeData = params.includeData;

      const res = await this.client.get<IN8nListResponse<IN8nExecution>>('/executions', {
        params: queryParams,
      });
      return res.data;
    } catch (err) {
      return this.handleError(err, 'ListExecutions');
    }
  }

  async getExecution(id: string, includeData = false): Promise<IN8nExecution> {
    try {
      const res = await this.client.get<IN8nExecution>(`/executions/${encodeURIComponent(id)}`, {
        params: { includeData },
      });
      return res.data;
    } catch (err) {
      return this.handleError(err, `GetExecution(${id})`);
    }
  }

  async deleteExecution(id: string): Promise<{ success: boolean; id: string }> {
    try {
      await this.client.delete(`/executions/${encodeURIComponent(id)}`);
      return { success: true, id };
    } catch (err) {
      return this.handleError(err, `DeleteExecution(${id})`);
    }
  }

  async retryExecution(
    id: string,
    loadWorkflow = false
  ): Promise<{ success: boolean; executionId?: string; data?: any }> {
    try {
      const res = await this.client.post(
        `/executions/${encodeURIComponent(id)}/retry`,
        { loadWorkflow }
      );
      return { success: true, executionId: res.data?.id, data: res.data };
    } catch (err) {
      return this.handleError(err, `RetryExecution(${id})`);
    }
  }

  // ---------------------------------------------------------------------------
  // Tags
  // ---------------------------------------------------------------------------

  async listTags(params?: { limit?: number; cursor?: string }): Promise<IN8nListResponse<IN8nTag>> {
    try {
      const res = await this.client.get<IN8nListResponse<IN8nTag>>('/tags', {
        params,
      });
      return res.data;
    } catch (err) {
      return this.handleError(err, 'ListTags');
    }
  }

  async createTag(name: string): Promise<IN8nTag> {
    try {
      const res = await this.client.post<IN8nTag>('/tags', { name });
      return res.data;
    } catch (err) {
      return this.handleError(err, `CreateTag(${name})`);
    }
  }

  async getTag(id: string): Promise<IN8nTag> {
    try {
      const res = await this.client.get<IN8nTag>(`/tags/${encodeURIComponent(id)}`);
      return res.data;
    } catch (err) {
      return this.handleError(err, `GetTag(${id})`);
    }
  }

  async updateTag(id: string, name: string): Promise<IN8nTag> {
    try {
      const res = await this.client.put<IN8nTag>(`/tags/${encodeURIComponent(id)}`, { name });
      return res.data;
    } catch (err) {
      return this.handleError(err, `UpdateTag(${id})`);
    }
  }

  async deleteTag(id: string): Promise<{ success: boolean; id: string }> {
    try {
      await this.client.delete(`/tags/${encodeURIComponent(id)}`);
      return { success: true, id };
    } catch (err) {
      return this.handleError(err, `DeleteTag(${id})`);
    }
  }

  // ---------------------------------------------------------------------------
  // Credentials
  // ---------------------------------------------------------------------------

  async getCredentialSchema(credentialTypeName: string): Promise<IN8nCredentialSchema> {
    try {
      const res = await this.client.get<IN8nCredentialSchema>(
        `/credentials/schema/${encodeURIComponent(credentialTypeName)}`
      );
      return res.data;
    } catch (err) {
      return this.handleError(err, `GetCredentialSchema(${credentialTypeName})`);
    }
  }

  // ---------------------------------------------------------------------------
  // Variables
  // ---------------------------------------------------------------------------

  async listVariables(): Promise<IN8nListResponse<IN8nVariable>> {
    try {
      const res = await this.client.get<IN8nListResponse<IN8nVariable>>('/variables');
      return res.data;
    } catch (err) {
      return this.handleError(err, 'ListVariables');
    }
  }

  async createVariable(key: string, value: string, type = 'string'): Promise<IN8nVariable> {
    try {
      const res = await this.client.post<IN8nVariable>('/variables', { key, value, type });
      return res.data;
    } catch (err) {
      return this.handleError(err, `CreateVariable(${key})`);
    }
  }

  async deleteVariable(id: string): Promise<{ success: boolean; id: string }> {
    try {
      await this.client.delete(`/variables/${encodeURIComponent(id)}`);
      return { success: true, id };
    } catch (err) {
      return this.handleError(err, `DeleteVariable(${id})`);
    }
  }

  // ---------------------------------------------------------------------------
  // Webhook / Direct Trigger
  // ---------------------------------------------------------------------------

  async triggerWebhook(
    urlOrPath: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'POST',
    data?: any,
    headers?: Record<string, string>
  ): Promise<{ status: number; statusText: string; data: any }> {
    try {
      let targetUrl = urlOrPath;
      if (!/^https?:\/\//i.test(targetUrl)) {
        const cleanPath = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
        targetUrl = `${this.config.rootUrl}${cleanPath}`;
      }

      const httpsAgent = this.config.ignoreSslIssues
        ? new https.Agent({ rejectUnauthorized: false })
        : undefined;

      const res = await axios({
        method,
        url: targetUrl,
        data,
        headers: headers || { 'Content-Type': 'application/json' },
        timeout: this.config.timeoutMs,
        httpsAgent,
      });

      return {
        status: res.status,
        statusText: res.statusText,
        data: res.data,
      };
    } catch (err) {
      return this.handleError(err, `TriggerWebhook(${urlOrPath})`);
    }
  }
}
