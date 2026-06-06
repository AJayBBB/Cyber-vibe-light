# Codex Hook 使用方式

## 放置位置

将 [hooks.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/codex/hooks.json) 复制到：

```text
~/.codex/hooks.json
```

当前 Codex 本地配置会记录每条 hook 的信任状态到 `~/.codex/config.toml` 的 `[hooks.state]` 下。

## 开启方式

在 Codex 中输入：

```text
/hooks
```

按提示信任并启用这些命令。

## 状态映射

- `UserPromptSubmit` -> `thinking`
- `PreToolUse` -> `thinking`
- `PermissionRequest` -> `approval`
- `Stop` -> `idle`
- `Error` -> `error`

官方公开文档目前只确认 Codex 存在 lifecycle hooks 和 managed hooks 策略；`~/.codex/hooks.json` 是当前本机 Codex 环境已验证的 Hook 入口。


GitHub 上有一个明确的 feature request（#22774），建议增加 ProviderError 或 TurnError 事件，覆盖以下场景：
HTTP 429 / rate limit
HTTP 5xx / 服务商不可用
超时
连接断开
流异常终止
建议的 payload 包含 status_code、error_kind、retry_after_ms 等字段，但目前 Codex 尚未实现
https://github.com/openai/codex/issues/22774