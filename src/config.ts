import dotenv from 'dotenv';

// Load environment variables from .env if present
dotenv.config();

export interface N8nConfig {
  baseUrl: string;       // Normalized API base URL ending with /api/v1
  rootUrl: string;      // Normalized root URL (e.g. https://n8n.example.com)
  apiKey: string;
  ignoreSslIssues: boolean;
  timeoutMs: number;
}

/**
 * Normalizes an n8n host/URL string into:
 * 1. rootUrl: e.g. "https://n8n.example.com"
 * 2. baseUrl: e.g. "https://n8n.example.com/api/v1"
 */
export function normalizeN8nUrls(rawUrl: string): { rootUrl: string; baseUrl: string } {
  let cleaned = rawUrl.trim();
  if (!cleaned) {
    throw new Error('N8N_API_URL or N8N_HOST must not be empty');
  }

  // Ensure protocol
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }

  // Remove trailing slashes
  cleaned = cleaned.replace(/\/+$/, '');

  // If URL already ends with /api/v1, derive root
  if (cleaned.endsWith('/api/v1')) {
    const rootUrl = cleaned.replace(/\/api\/v1$/, '');
    return { rootUrl, baseUrl: cleaned };
  }

  // If URL ends with /api (without /v1)
  if (cleaned.endsWith('/api')) {
    const rootUrl = cleaned.replace(/\/api$/, '');
    return { rootUrl, baseUrl: `${cleaned}/v1` };
  }

  // Otherwise treat as root
  return {
    rootUrl: cleaned,
    baseUrl: `${cleaned}/api/v1`,
  };
}

/**
 * Loads configuration from environment variables or overrides
 */
export function loadConfig(overrides?: Partial<N8nConfig>): N8nConfig {
  const rawUrl =
    overrides?.baseUrl ||
    process.env.N8N_API_URL ||
    process.env.N8N_HOST ||
    process.env.N8N_BASE_URL ||
    '';

  const apiKey =
    overrides?.apiKey ||
    process.env.N8N_API_KEY ||
    process.env.N8N_APIKEY ||
    '';

  const ignoreSsl =
    overrides?.ignoreSslIssues ??
    (process.env.N8N_IGNORE_SSL_ISSUES === 'true' ||
      process.env.N8N_REJECT_UNAUTHORIZED === 'false' ||
      process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0');

  const timeoutMs =
    overrides?.timeoutMs ??
    (process.env.N8N_TIMEOUT_MS ? parseInt(process.env.N8N_TIMEOUT_MS, 10) : 30000);

  let rootUrl = '';
  let baseUrl = '';

  if (rawUrl) {
    const normalized = normalizeN8nUrls(rawUrl);
    rootUrl = normalized.rootUrl;
    baseUrl = normalized.baseUrl;
  }

  return {
    rootUrl,
    baseUrl,
    apiKey,
    ignoreSslIssues: Boolean(ignoreSsl),
    timeoutMs: isNaN(timeoutMs) ? 30000 : timeoutMs,
  };
}
