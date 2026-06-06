# OpenCode Hook 使用方式

## 放置位置

OpenCode 官方方式不是 `hooks.json`，而是插件文件。将 [plugins/vibe-light.ts](/Users/ajay13/project/trae/vibe/vibe_light/examples/opencode/plugins/vibe-light.ts) 复制到项目插件目录：

```text
.opencode/plugins/vibe-light.ts
```

也可以放到全局插件目录：

```text
~/.config/opencode/plugins/vibe-light.ts
```

然后将 [opencode.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/opencode/opencode.json) 中的 `plugin` 数组合并到项目或全局 OpenCode 配置。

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

`hooks.json` 只作为跨客户端 curl payload 参考，不是 OpenCode 官方配置入口。旧的 [vibe-light.js](/Users/ajay13/project/trae/vibe/vibe_light/examples/opencode/vibe-light.js) 仅保留给不启用 TypeScript 插件的环境参考。

## 状态映射

- `"tool.execute.before"` -> `thinking`
- `"tool.execute.after"` -> `idle`
- `event.type === "permission.asked"` -> `approval`
- `event.type === "session.idle"` -> `idle`
- `event.type === "session.error"` -> `error`

官方文档：<https://opencode.ai/docs/plugins/>
