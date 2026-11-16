import { describe, it, expect } from 'vitest';
import { normalizeN8nUrls, loadConfig } from '../src/config.js';

describe('Config & URL normalization', () => {
  it('should normalize root URL without trailing slash or /api/v1', () => {
    const res = normalizeN8nUrls('https://n8n.example.com');
    expect(res.rootUrl).toBe('https://n8n.example.com');
    expect(res.baseUrl).toBe('https://n8n.example.com/api/v1');
  });

  it('should normalize URL with trailing slashes', () => {
    const res = normalizeN8nUrls('https://n8n.example.com///');
    expect(res.rootUrl).toBe('https://n8n.example.com');
    expect(res.baseUrl).toBe('https://n8n.example.com/api/v1');
  });

  it('should normalize URL ending with /api/v1', () => {
    const res = normalizeN8nUrls('https://n8n.example.com/api/v1');
    expect(res.rootUrl).toBe('https://n8n.example.com');
    expect(res.baseUrl).toBe('https://n8n.example.com/api/v1');
  });

  it('should normalize URL ending with /api', () => {
    const res = normalizeN8nUrls('https://n8n.example.com/api');
    expect(res.rootUrl).toBe('https://n8n.example.com');
    expect(res.baseUrl).toBe('https://n8n.example.com/api/v1');
  });

  it('should prepend https if protocol is missing', () => {
    const res = normalizeN8nUrls('n8n.local:5678');
    expect(res.rootUrl).toBe('https://n8n.local:5678');
    expect(res.baseUrl).toBe('https://n8n.local:5678/api/v1');
  });

  it('should load config with overrides', () => {
    const conf = loadConfig({
      baseUrl: 'http://custom-n8n:5678',
      apiKey: 'test-key-123',
      ignoreSslIssues: true,
      timeoutMs: 15000,
    });
    expect(conf.baseUrl).toBe('http://custom-n8n:5678/api/v1');
    expect(conf.rootUrl).toBe('http://custom-n8n:5678');
    expect(conf.apiKey).toBe('test-key-123');
    expect(conf.ignoreSslIssues).toBe(true);
    expect(conf.timeoutMs).toBe(15000);
  });
});
