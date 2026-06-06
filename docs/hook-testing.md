# Hook 联调与 Python 测试

## 当前 payload 约定

Vibe Light 的接收端只关心最小状态 payload。客户端 Hook 可以发送完整 payload，也可以只发送下面这些字段：

```json
{
  "provider": "codex",
  "status": "thinking",
  "event": "PreToolUse"
}
```

状态值：

- `idle`: 空闲
- `thinking`: 思考中或工具执行中
- `approval`: 等待确认
- `error`: 报错

Provider 值推荐使用：

- `codex`
- `claude_code`
- `opencode`
- `gemini`
- `openclaw`
- `hermes`

接收端会根据 `source.app`、`source.sender`、`provider`、`tool` 等字段推断 Provider，并套用对应颜色配置。

## 样例 payload

四种状态的样例放在 [docs/hook_payloads](/Users/ajay13/project/trae/vibe/vibe_light/docs/hook_payloads)：

- [idle.json](/Users/ajay13/project/trae/vibe/vibe_light/docs/hook_payloads/idle.json)
- [thinking.json](/Users/ajay13/project/trae/vibe/vibe_light/docs/hook_payloads/thinking.json)
- [approval.json](/Users/ajay13/project/trae/vibe/vibe_light/docs/hook_payloads/approval.json)
- [error.json](/Users/ajay13/project/trae/vibe/vibe_light/docs/hook_payloads/error.json)

## 客户端 Hook 配置

主要示例在 [examples](/Users/ajay13/project/trae/vibe/vibe_light/examples)：

- [examples/codex/hooks.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/codex/hooks.json): 放到 `~/.codex/hooks.json`，在 Codex 中通过 `/hooks` 信任启用。
- [examples/claude_code/settings.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/claude_code/settings.json): 合并到 `~/.claude/settings.json`、`.claude/settings.json` 或 `.claude/settings.local.json`。
- [examples/gemini/settings.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/gemini/settings.json): 合并到 `.gemini/settings.json`、`~/.gemini/settings.json` 或 `/etc/gemini-cli/settings.json`。
- [examples/opencode/opencode.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/opencode/opencode.json): 注册 OpenCode 插件。
- [examples/opencode/plugins/vibe-light.ts](/Users/ajay13/project/trae/vibe/vibe_light/examples/opencode/plugins/vibe-light.ts): 放到 `.opencode/plugins/` 或 `~/.config/opencode/plugins/`。
- [examples/openclaw/vibe-light/HOOK.md](/Users/ajay13/project/trae/vibe/vibe_light/examples/openclaw/vibe-light/HOOK.md) + [handler.ts](/Users/ajay13/project/trae/vibe/vibe_light/examples/openclaw/vibe-light/handler.ts): 放到 `~/.openclaw/hooks/vibe-light/` 或 `<workspace>/hooks/vibe-light/`。
- [examples/hermes/config.yaml](/Users/ajay13/project/trae/vibe/vibe_light/examples/hermes/config.yaml): 合并到 `~/.hermes/config.yaml` 或 `cli-config.yaml`。
- 除 Codex 外，`claude_code`、`gemini`、`opencode`、`openclaw`、`hermes` 目录下的 `hooks.json` 只保留为通用 curl fallback，不作为官方主入口。

## 官方事件映射

Claude Code：

- `UserPromptSubmit` -> `thinking`
- `PreToolUse` -> `thinking`
- `PermissionRequest` -> `approval`
- `Stop` -> `idle`
- `StopFailure`、`PostToolUseFailure` -> `error`

OpenCode：

- `"tool.execute.before"` -> `thinking`
- `"tool.execute.after"` -> `idle`
- `event.type === "permission.asked"` -> `approval`
- `event.type === "session.idle"` -> `idle`
- `event.type === "session.error"` -> `error`

Gemini CLI：

- `SessionStart` -> `idle`
- `BeforeAgent` -> `thinking`
- `BeforeTool` -> `thinking`
- `Notification` -> `approval`
- `AfterAgent` -> `idle`
- `SessionEnd` -> `idle`
- Gemini CLI 官方 Hook 事件中没有通用 `Error` lifecycle，错误灯效可由外层错误脚本发送。

OpenClaw：

- `command:new` -> `idle`
- `command:reset` -> `idle`
- `agent:bootstrap` -> `thinking`
- `permission:asked` -> `approval`
- `session:error` -> `error`

Hermes：

- `on_session_start` -> `idle`
- `pre_llm_call` -> `thinking`
- `pre_tool_call` -> `thinking`
- `post_tool_call` -> `idle`
- `subagent_stop` -> `idle`

## 启动本地监听

如果已经在 uTools 里打开插件并点击“启动监听”，插件自己就是 Hook 接收端，不需要再启动 Python Mock 服务。

下面脚本只用于脱离插件、单独验证 Python 发送器的协议格式。

```bash
cd /Users/ajay13/project/trae/vibe/vibe_light
python3 docs/scripts/demo_sequence.py --delay 1.5
```

切换 Provider：

```bash
cd /Users/ajay13/project/trae/vibe/vibe_light
python3 docs/scripts/demo_sequence.py --provider opencode --delay 1.2
python3 docs/scripts/demo_sequence.py --provider gemini --delay 1.2
python3 docs/scripts/demo_sequence.py --provider openclaw --delay 1.2
python3 docs/scripts/demo_sequence.py --provider hermes --delay 1.2
```

发送单个状态：

```bash
cd /Users/ajay13/project/trae/vibe/vibe_light
python3 docs/scripts/send_hook.py --status thinking --provider claude_code
```

发送样例文件：

```bash
cd /Users/ajay13/project/trae/vibe/vibe_light
python3 docs/scripts/send_hook.py --payload-file docs/hook_payloads/approval.json
```

只打印 payload、不发请求：

```bash
cd /Users/ajay13/project/trae/vibe/vibe_light
python3 docs/scripts/send_hook.py --status idle --print-only
```

## 运行测试

测试不依赖第三方库：

```bash
cd /Users/ajay13/project/trae/vibe/vibe_light
python3 -m unittest discover -s tests -p "test_*.py"
```

当前测试覆盖：

- payload 基础字段和状态扩展字段
- 非法状态校验
- 向本地 HTTP 服务发送 JSON POST 请求
