import type { BlenderAIPlugin } from './types.js';

/**
 * サンプル Plugin — Marketplace 拡張の雛形
 */
export const examplePlugin: BlenderAIPlugin = {
  manifest: {
    id: 'example.thicken-tree',
    name: 'Thicken Tree Helper',
    version: '0.1.0',
    description: '「木をもっと太く」を補助するサンプルプラグイン',
    providesMethods: ['helper.thicken_tree'],
  },
  activate(ctx) {
    ctx.registerTool({
      name: 'helper.thicken_tree',
      description: '名前に Tree/Trunk を含むオブジェクトの X/Y スケールを太くする',
      parameters: {
        type: 'object',
        properties: {
          factor: { type: 'number', description: '拡大倍率（既定 1.3）' },
          object: { type: 'string' },
        },
      },
      async execute(args) {
        const factor = Number(args.factor ?? 1.3);
        const name = String(args.object ?? 'Tree_Trunk');
        return ctx.executeBlender('object.scale', {
          names: [name],
          value: [factor, factor, 1],
        });
      },
    });
    ctx.log('info', 'example plugin activated');
  },
};
