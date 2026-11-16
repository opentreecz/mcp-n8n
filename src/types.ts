export interface IN8nNodePosition {
  [index: number]: number;
}

export interface IN8nNode {
  id?: string;
  name: string;
  type: string;
  typeVersion: number;
  position: [number, number] | number[];
  parameters?: Record<string, any>;
  credentials?: Record<string, any>;
  disabled?: boolean;
  notes?: string;
  notesInFlow?: boolean;
  webhookId?: string;
  [key: string]: any;
}

export interface IN8nConnectionDestination {
  node: string;
  type: string;
  index: number;
}

export interface IN8nConnections {
  [sourceNodeName: string]: {
    [connectionType: string]: Array<IN8nConnectionDestination[]>;
  };
}

export interface IN8nWorkflowSettings {
  saveExecutionProgress?: boolean;
  saveManualExecutions?: boolean;
  saveDataErrorExecution?: 'all' | 'none';
  saveDataSuccessExecution?: 'all' | 'none';
  executionTimeout?: number;
  errorWorkflow?: string;
  timezone?: string;
  callerPolicy?: string;
  [key: string]: any;
}

export interface IN8nTag {
  id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface IN8nWorkflow {
  id: string;
  name: string;
  active: boolean;
  nodes: IN8nNode[];
  connections: IN8nConnections;
  settings?: IN8nWorkflowSettings;
  staticData?: any;
  meta?: any;
  pinData?: Record<string, any>;
  versionId?: string;
  tags?: Array<IN8nTag | string>;
  createdAt?: string;
  updatedAt?: string;
}

export interface IN8nExecution {
  id: string;
  finished: boolean;
  mode: string;
  retryOf?: string;
  retrySuccessId?: string;
  status: 'success' | 'error' | 'waiting' | 'running' | 'new' | 'unknown' | string;
  startedAt: string;
  stoppedAt?: string;
  workflowId: string;
  workflowData?: {
    id: string;
    name: string;
  };
  data?: {
    resultData?: {
      runData?: Record<string, any>;
      error?: {
        message?: string;
        stack?: string;
        name?: string;
        description?: string;
        context?: any;
      };
    };
    executionData?: any;
  };
}

export interface IN8nVariable {
  id: string;
  key: string;
  value: string;
  type?: string;
}

export interface IN8nCredentialSchema {
  name: string;
  displayName: string;
  properties: Array<{
    displayName: string;
    name: string;
    type: string;
    default?: any;
    description?: string;
    required?: boolean;
    typeOptions?: Record<string, any>;
  }>;
}

export interface IN8nListResponse<T> {
  data: T[];
  nextCursor?: string | null;
}
