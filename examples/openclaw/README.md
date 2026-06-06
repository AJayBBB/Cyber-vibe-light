# Openclaw Hook 使用方式

## 放置位置

将 [vibe-light](/Users/ajay13/project/trae/vibe/vibe_light/examples/openclaw/vibe-light) 目录复制到 OpenClaw Hook 目录：

```text
~/.openclaw/hooks/vibe-light/
```

工作区级配置也可以放到：

```text
<workspace>/hooks/vibe-light/
```

目录内包含：

- [HOOK.md](/Users/ajay13/project/trae/vibe/vibe_light/examples/openclaw/vibe-light/HOOK.md): Hook 元数据和订阅事件
- [handler.ts](/Users/ajay13/project/trae/vibe/vibe_light/examples/openclaw/vibe-light/handler.ts): 发送 Vibe Light 状态的处理逻辑

## 开启方式

```bash
openclaw hooks list
openclaw hooks enable vibe-light
openclaw hooks check
openclaw gateway restart
```

旧的 [hooks.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/openclaw/hooks.json) 只保留为通用 curl fallback，不作为 OpenClaw 主配置入口。

## 状态映射

- `command:new` -> `idle`
- `command:reset` -> `idle`
- `agent:bootstrap` -> `thinking`
- `permission:asked` -> `approval`
- `session:error` -> `error`
