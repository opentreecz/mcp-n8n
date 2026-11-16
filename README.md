# mcp-n8n ⚡

A high-performance **Model Context Protocol (MCP)** server for interacting with, configuring, and monitoring **[n8n](https://n8n.io)** instances over HTTPS.

Designed for seamless integration with **Claude Code**, **Claude Desktop**, **OpenCode**, **Antigravity**, **Codex**, and any other MCP-compatible AI assistant.

---

## 🌟 Features

- **Full Workflow Lifecycle Management**:
  - Search, retrieve, create, update, and delete workflows.
  - Activate and deactivate workflows on demand.
  - Search workflows containing specific node types (e.g. `webhook`, `httpRequest`, `openAi`).
  - Pre-deployment validation of workflow JSON schemas and connections.
- **Executions & Observability**:
  - List execution histories with status filtering (`success`, `error`, `waiting`).
  - Inspect execution details, node payloads, and failure stack traces.
  - Retry failed executions or delete stale execution logs.
- **Tags & Organization**:
  - Full CRUD operations for workflow tags.
- **Credentials & Variables**:
  - Inspect credential schemas and required parameters without leaking secrets.
  - Manage global environment variables across your n8n workspace.
- **Webhook & Integration Testing**:
  - Send direct HTTP requests (`GET`, `POST`, `PUT`, `DELETE`) to test webhook triggers.
- **Enterprise & Self-Hosted Ready**:
  - Full HTTPS support with optional self-signed certificate bypass (`N8N_IGNORE_SSL_ISSUES=true`).
  - Robust error handling with clear diagnostic hints.

---

## 🛠️ Tool Catalog (24 Tools)

| Category | Tool | Description |
|---|---|---|
| **Health** | `n8n_health_check` | Verify connectivity and API key validity with n8n instance. |
| **Workflows** | `n8n_list_workflows` | List workflows with pagination, tags, name, and active status filters. |
| | `n8n_get_workflow` | Get full JSON or compact summary of a workflow by ID. |
| | `n8n_create_workflow` | Create a new workflow (nodes, connections, settings, tags). |
| | `n8n_update_workflow` | Update workflow properties, nodes, connections, or settings. |
| | `n8n_delete_workflow` | Delete a workflow by ID. |
| | `n8n_activate_workflow` | Activate workflow triggers (cron, webhooks, polls). |
| | `n8n_deactivate_workflow` | Deactivate workflow triggers. |
| **Executions** | `n8n_list_executions` | List executions filtered by workflow ID and status. |
| | `n8n_get_execution` | Retrieve detailed execution data, node run logs, and error traces. |
| | `n8n_delete_execution` | Delete an execution log by ID. |
| | `n8n_retry_execution` | Retry a failed execution (optionally reloading current workflow). |
| **Tags** | `n8n_list_tags` | List all workflow tags. |
| | `n8n_create_tag` | Create a new workflow tag. |
| | `n8n_get_tag` | Get tag details by ID. |
| | `n8n_update_tag` | Update a tag's name. |
| | `n8n_delete_tag` | Delete a tag by ID. |
| **Credentials** | `n8n_get_credential_schema` | Inspect required parameters and schema for any credential type. |
| **Variables** | `n8n_list_variables` | List configured environment variables. |
| | `n8n_create_variable` | Create a global environment variable. |
| | `n8n_delete_variable` | Delete an environment variable by ID. |
| **Utilities** | `n8n_search_workflows_by_node_type` | Find workflows containing specific node types (e.g. `slack`, `code`). |
| | `n8n_validate_workflow_json` | Statically validate workflow JSON structure before creating/updating. |
| | `n8n_trigger_webhook` | Dispatch test payloads to n8n webhook URLs and receive response. |

---

## ⚙️ Configuration & Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `N8N_API_URL` | **Yes** | — | Base URL of your n8n instance (e.g., `https://n8n.example.com` or `https://n8n.example.com/api/v1`). |
| `N8N_API_KEY` | **Yes** | — | API key generated in n8n (*Settings* -> *n8n API*). |
| `N8N_IGNORE_SSL_ISSUES` | No | `false` | Set to `true` to allow self-signed certificates on self-hosted instances. |
| `N8N_TIMEOUT_MS` | No | `30000` | HTTP request timeout in milliseconds. |

> **Note:** `N8N_HOST` or `N8N_BASE_URL` can also be used interchangeably with `N8N_API_URL`.

---

## 🚀 Setup & Installation

### Option 1: Install & Build from Source

```bash
git clone https://github.com/your-username/mcp_n8n.git
cd mcp_n8n
npm install
npm run build
```

You can link it globally for convenience:
```bash
npm link
# You can now invoke 'mcp-n8n' from anywhere
```

---

## 🔌 Client Configuration

### 1. Claude Code
Add to your project's `claude.json` or run:
```bash
claude mcp add n8n node /path/to/mcp_n8n/dist/index.js --env N8N_API_URL="https://your-n8n-instance.com" --env N8N_API_KEY="your-api-key"
```

Or manually in `~/.claude/settings.json` or `.claude/config.json`:
```json
{
  "mcpServers": {
    "n8n": {
      "command": "node",
      "args": ["/path/to/mcp_n8n/dist/index.js"],
      "env": {
        "N8N_API_URL": "https://your-n8n-instance.com",
        "N8N_API_KEY": "your-api-key",
        "N8N_IGNORE_SSL_ISSUES": "false"
      }
    }
  }
}
```

### 2. Antigravity & OpenCode / Codex
Add to your MCP configuration file (e.g. `mcp_servers.json` or client settings):

```json
{
  "mcpServers": {
    "n8n": {
      "command": "node",
      "args": ["/home/lukas/git/mcp_n8n/dist/index.js"],
      "env": {
        "N8N_API_URL": "https://your-n8n-instance.com",
        "N8N_API_KEY": "your-api-key"
      }
    }
  }
}
```

### 3. Claude Desktop
In `~/.config/Claude/claude_desktop_config.json` (Linux) or `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS):

```json
{
  "mcpServers": {
    "n8n": {
      "command": "node",
      "args": ["/path/to/mcp_n8n/dist/index.js"],
      "env": {
        "N8N_API_URL": "https://your-n8n-instance.com",
        "N8N_API_KEY": "your-api-key"
      }
    }
  }
}
```

---

## 🧪 Development & Testing

Run tests with Vitest:
```bash
npm test
```

Start in development mode with live TypeScript execution:
```bash
npm run dev
```

Rebuild:
```bash
npm run build
```

---

## 📄 License
MIT
