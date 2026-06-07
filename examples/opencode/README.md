# OpenCode Hook 使用方式

## 放置位置

OpenCode 官方方式不是 `hooks.json`，而是插件文件。将 [plugins/vibe-light.ts](https://github.com/AJayBBB/Cyber-vibe-light/blob/main/vibe-light/examples/opencode/plugins/vibe-light.ts) 复制到项目插件目录：

```text
.opencode/plugins/vibe-light.ts
```

也可以放到全局插件目录：

```text
~/.config/opencode/plugins/vibe-light.ts
```

然后将 [opencode.json](https://github.com/AJayBBB/Cyber-vibe-light/blob/main/vibe-light/examples/opencode/opencode.json) 中的 `plugin` 数组合并到项目或全局 OpenCode 配置。

## 开启方式

OpenCode 插件通过导出函数启用 Hook：

```ts
export const VibeLightPlugin = async () => {
  return {
    "tool.execute.before": async () => {},
    event: async ({ event }) => {},
  };
};
```

`hooks.json` 只作为跨客户端 curl payload 参考，不是 OpenCode 官方配置入口。旧的 [vibe-light.js](https://github.com/AJayBBB/Cyber-vibe-light/blob/main/vibe-light/examples/opencode/vibe-light.js) 仅保留给不启用 TypeScript 插件的环境参考。

## 支持的事件

### 当前示例中使用的事件

OpenCode 通过 TypeScript 插件方式集成,当前 `vibe-light-plugin.ts` 中使用的事件:

| 事件名 | 触发时机 | 映射状态 |
|--------|---------|---------|
| tool.execute.before | 工具执行前 | thinking |
| tool.execute.after | 工具执行后 | idle |
| permission.asked | 请求权限确认 | approval |
| session.idle | 会话空闲 | idle |
| session.error | 会话错误 | error |

### 完整的官方事件列表

OpenCode 支持的事件预计 20+ 个。由于使用 TypeScript 插件方式,事件监听在代码层面实现。

**典型事件类别:**

- **Session 生命周期**: 
  - `session.start` - 会话开始
  - `session.idle` - 会话空闲
  - `session.end` - 会话结束
  - `session.error` - 会话错误

- **Tool 执行**: 
  - `tool.execute.before` - 工具执行前
  - `tool.execute.after` - 工具执行后(成功)
  - `tool.execute.error` - 工具执行失败

- **权限交互**: 
  - `permission.asked` - 请求权限
  - `permission.granted` - 权限已授予
  - `permission.denied` - 权限被拒绝

- **错误处理**: 
  - `error` - 通用错误事件
  - `session.error` - 会话级错误
  - `tool.execute.error` - 工具执行错误

参考 OpenCode 官方插件文档获取完整事件列表: https://opencode.ai/docs/plugins/

### 自定义扩展

修改 `vibe-light-plugin.ts` 添加新的事件监听器:

```typescript
import { definePlugin } from '@opencode/plugin-sdk';

export default definePlugin({
  name: 'vibe-light',
  version: '1.0.0',
  
  hooks: {
    // 已有的事件
    'tool.execute.before': async (context) => {
      await sendToVibe('thinking', 'opencode', context);
    },
    
    // 添加新事件:会话开始
    'session.start': async (context) => {
      await sendToVibe('idle', 'opencode', context);
    },
    
    // 添加新事件:会话结束
    'session.end': async (context) => {
      await sendToVibe('idle', 'opencode', context);
    },
    
    // 添加新事件:权限授予
    'permission.granted': async (context) => {
      await sendToVibe('idle', 'opencode', context);
    }
  }
});

async function sendToVibe(status: string, provider: string, context: any) {
  await fetch('http://127.0.0.1:3030/hook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider,
      status,
      event: context.eventType || 'unknown',
      payload: context
    })
  });
}
```

### 故障排查

#### Hook 未触发

1. 检查 Vibe Light 是否启动(端口 3030)
2. 确认 TypeScript 插件已正确编译和加载
3. 检查 OpenCode 插件目录: `~/.opencode/plugins/vibe-light/`
4. 查看 OpenCode 日志: `opencode --verbose`

#### 插件未加载

- 确认 `package.json` 和 `vibe-light-plugin.ts` 在插件目录
- 重启 OpenCode 以重新加载插件
- 检查 TypeScript 编译错误: `tsc --noEmit`
- 确认插件在 OpenCode 配置中已启用

#### 网络请求失败

- 测试端口连通性: `python3 ~/.opencode/vibe-light/hook.py thinking opencode`
- 检查防火墙设置
- 确认 Vibe Light 监听的端口号

## 状态映射

- `"tool.execute.before"` -> `thinking`
- `"tool.execute.after"` -> `idle`
- `event.type === "permission.asked"` -> `approval`
- `event.type === "session.idle"` -> `idle`
- `event.type === "session.error"` -> `error`

官方文档：<https://opencode.ai/docs/plugins/>
