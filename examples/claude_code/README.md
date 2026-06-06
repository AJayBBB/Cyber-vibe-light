# Claude Code Hook 使用方式

## 放置位置

将 [settings.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/claude_code/settings.json) 中的 `hooks` 合并到任一 Claude Code settings 文件：

```text
~/.claude/settings.json
.claude/settings.json
.claude/settings.local.json
```

项目内共享配置推荐 `.claude/settings.json`，个人本地配置推荐 `~/.claude/settings.json` 或 `.claude/settings.local.json`。

## 开启方式

Claude Code 官方 Hook 配置直接写在 settings 的 `hooks` 对象中。命令类型使用：

```json
{
  "type": "command",
  "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook ..."
}
```

Claude Code 会在事件触发时把事件 JSON 通过 `stdin` 传给 command hook；这里不读取 stdin，只发送 Vibe Light 状态。

旧的 [hooks.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/claude_code/hooks.json) 只保留为通用 curl fallback；官方主入口以 settings 文件为准。

## 状态映射

- `UserPromptSubmit` -> `thinking`
- `PreToolUse` -> `thinking`
- `PermissionRequest` -> `approval`
- `Stop` -> `idle`
- `StopFailure` -> `error`
- `PostToolUseFailure` -> `error`

官方文档：<https://code.claude.com/docs/en/hooks>
