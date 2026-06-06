# Gemini CLI Hook 使用方式

## 放置位置

将 [settings.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/gemini/settings.json) 合并到 Gemini CLI settings 文件：

```text
.gemini/settings.json
~/.gemini/settings.json
/etc/gemini-cli/settings.json
```

项目配置优先使用 `.gemini/settings.json`，个人全局配置使用 `~/.gemini/settings.json`。

## 开启方式

Gemini CLI 官方 Hook 配置写在 settings 的 `hooks` 对象中。命令类型使用：

```json
{
  "name": "vibe-light-thinking-before-agent",
  "type": "command",
  "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook ..."
}
```

Gemini CLI 要求 hook 脚本 stdout 只能输出最终 JSON，所以示例中的 `curl` 使用 `-o /dev/null`，并用 `|| true` 避免 Vibe Light 未启动时阻塞 Gemini。

示例已包含：

```json
{
  "hooksConfig": {
    "enabled": true,
    "notifications": true
  }
}
```

旧的 [hooks.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/gemini/hooks.json) 只保留为通用 curl fallback；主配置入口以 settings 文件为准。

## 状态映射

- `BeforeAgent` -> `thinking`
- `BeforeTool` -> `thinking`
- `Notification` -> `approval`
- `AfterAgent` -> `idle`
- `SessionStart` -> `idle`
- `SessionEnd` -> `idle`

Gemini CLI 官方 Hook 事件里没有通用的 `Error` lifecycle 事件。需要错误灯效时，可以在外层错误处理脚本里发送：

```bash
curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook \
  -H 'Content-Type: application/json' \
  -d '{"provider":"gemini","status":"error","event":"Error"}' || true
```

官方文档：<https://github.com/google-gemini/gemini-cli/blob/main/docs/hooks/index.md>
