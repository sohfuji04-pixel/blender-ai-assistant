import { describe, expect, it } from 'vitest';
import { GAME_TEMPLATES } from '../src/shared/templates';
import { BlenderMethods } from '../src/shared/blenderMethods';
import { isJsonRpcError } from '../src/shared/jsonrpc';
import { listMcpToolSchemas } from '../src/backend/mcp/toolDefinitions';

describe('GAME_TEMPLATES', () => {
  it('includes required game templates', () => {
    const labels = GAME_TEMPLATES.map((t) => t.label);
    expect(labels).toContain('可愛い牧場少女を作成');
    expect(labels).toContain('世界樹を作成');
    expect(labels).toContain('FBXを書き出し');
    expect(labels).toContain('glTFを書き出し');
  });

  it('has unique ids', () => {
    const ids = GAME_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('BlenderMethods', () => {
  it('exposes core object methods', () => {
    expect(BlenderMethods.objectAddCube).toBe('object.add_cube');
    expect(BlenderMethods.exportFbx).toBe('export.fbx');
  });
});

describe('JSON-RPC helpers', () => {
  it('detects error responses', () => {
    expect(
      isJsonRpcError({
        jsonrpc: '2.0',
        id: 1,
        error: { code: -1, message: 'x' },
      }),
    ).toBe(true);
    expect(
      isJsonRpcError({
        jsonrpc: '2.0',
        id: 1,
        result: {},
      }),
    ).toBe(false);
  });
});

describe('MCP tools', () => {
  it('lists schemas with template.run', () => {
    const names = listMcpToolSchemas().map((t) => t.name);
    expect(names).toContain('template.run');
    expect(names).toContain('object.add_cube');
  });
});
