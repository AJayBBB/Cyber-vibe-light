# Hermes Hook 使用方式

## 放置位置

将 [config.yaml](/Users/ajay13/project/trae/vibe/vibe_light/examples/hermes/config.yaml) 中的 `hooks` 配置合并到 Hermes 配置文件：

```text
~/.hermes/config.yaml
cli-config.yaml
```

## 开启方式

Hermes Hook 需要显式接受。任选一种方式：

```bash
hermes --accept-hooks
HERMES_ACCEPT_HOOKS=1 hermes
```

也可以在配置文件中设置：

```yaml
hooks_auto_accept: true
```

示例默认保留 `hooks_auto_accept: false`，便于首次使用时手动确认。

旧的 [hooks.json](/Users/ajay13/project/trae/vibe/vibe_light/examples/hermes/hooks.json) 只保留为通用 curl fallback，不作为 Hermes 主配置入口。

## 状态映射

- `on_session_start` -> `idle`
- `pre_llm_call` -> `thinking`
- `pre_tool_call` -> `thinking`
- `post_tool_call` -> `idle`
- `subagent_stop` -> `idle`

如果需要错误灯效，可在外层错误处理脚本中发送 `provider=hermes,status=error` 的 curl fallback。
