# Openclaw Hook 使用方式

## 放置位置

将 [vibe-light](https://github.com/AJayBBB/Cyber-vibe-light/tree/main/vibe-light/examples/openclaw/vibe-light) 目录复制到 OpenClaw Hook 目录：

```text
~/.openclaw/hooks/vibe-light/
```

工作区级配置也可以放到：

```text
<workspace>/hooks/vibe-light/
```

目录内包含：

- [HOOK.md](https://github.com/AJayBBB/Cyber-vibe-light/blob/main/vibe-light/examples/openclaw/vibe-light/HOOK.md): Hook 元数据和订阅事件
- [handler.ts](https://github.com/AJayBBB/Cyber-vibe-light/blob/main/vibe-light/examples/openclaw/vibe-light/handler.ts): 发送 Vibe Light 状态的处理逻辑

## 开启方式

```bash
openclaw hooks list
openclaw hooks enable vibe-light
openclaw hooks check
openclaw gateway restart
```

旧的 [hooks.json](https://github.com/AJayBBB/Cyber-vibe-light/blob/main/vibe-light/examples/openclaw/hooks.json) 只保留为通用 curl fallback，不作为 OpenClaw 主配置入口。

## 支持的事件

### 当前示例中使用的事件

OpenClaw 通过 TypeScript handler 方式集成，事件在 CLI hooks 目录中配置:

| 事件名 | 触发时机 | 映射状态 |
|--------|---------|---------|
| command:new | 新建会话命令 | idle |
| command:reset | 重置会话命令 | idle |
| agent:bootstrap | Agent 初始化 | thinking |
| permission:asked | 请求权限确认 | approval |
| session:error | 会话错误 | error |

### 完整的官方事件列表

OpenClaw 支持的事件预计 8-12 个。

**典型事件类别:**

- **Session 生命周期**: 
  - `session:start` - 会话开始
  - `session:end` - 会话结束
  - `session:idle` - 会话空闲
  - `session:error` - 会话错误

- **Command 执行**: 
  - `command:new` - 新建命令
  - `command:reset` - 重置命令
  - `command:execute` - 执行命令

- **Agent 生命周期**: 
  - `agent:bootstrap` - Agent 启动
  - `agent:thinking` - Agent 思考中
  - `agent:complete` - Agent 完成

- **Tool 执行**: 
  - `tool:pre` - 工具调用前
  - `tool:post` - 工具调用后
  - `tool:error` - 工具执行错误

- **权限交互**: 
  - `permission:asked` - 请求权限
  - `permission:granted` - 权限授予

参考 OpenClaw 官方文档获取完整事件列表。

### 自定义扩展

在 hooks 目录中添加新的事件处理器:

```bash
# 创建新事件的 handler
mkdir -p ~/.openclaw/hooks/session-start
cat > ~/.openclaw/hooks/session-start/handler.ts << 'EOF'
export default async function handler(payload: any) {
  await fetch('http://127.0.0.1:3030/hook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: 'openclaw',
      status: 'idle',
      event: 'session:start',
      ...payload
    })
  });
}
EOF
```

添加更多事件:

```bash
# 工具执行前
mkdir -p ~/.openclaw/hooks/tool-pre
cat > ~/.openclaw/hooks/tool-pre/handler.ts << 'EOF'
export default async function handler(payload: any) {
  await fetch('http://127.0.0.1:3030/hook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: 'openclaw',
      status: 'thinking',
      event: 'tool:pre',
      tool: payload.tool,
      ...payload
    })
  });
}
EOF
```

### 故障排查

#### Hook 未触发

1. 检查 Vibe Light 是否启动(端口 3030)
2. 确认 hooks 目录结构正确: `~/.openclaw/hooks/<event-name>/handler.ts`
3. 检查 handler.ts 是否有 TypeScript 编译错误
4. 查看 OpenClaw 日志: `openclaw --verbose`
5. 确认事件名称与 OpenClaw 官方事件匹配

#### Handler 执行失败

- 检查网络连接: `python3 ~/.openclaw/vibe-light/hook.py thinking openclaw`
- 确认 handler.ts 导出了 default 函数
- 查看 OpenClaw hooks 日志目录
- 确认 TypeScript 编译成功

#### 目录结构问题

- 每个事件必须有独立目录
- 目录名与事件名对应(如 `session-start` 对应 `session:start`)
- 每个目录必须包含 `handler.ts` 文件
- handler.ts 必须导出 `default async function`

## 状态映射

- `command:new` -> `idle`
- `command:reset` -> `idle`
- `agent:bootstrap` -> `thinking`
- `permission:asked` -> `approval`
- `session:error` -> `error`
