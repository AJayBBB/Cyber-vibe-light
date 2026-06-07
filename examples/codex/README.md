# Codex Hook 使用方式

## 放置位置

将 [hooks.json](https://github.com/AJayBBB/Cyber-vibe-light/blob/main/vibe-light/examples/codex/hooks.json) 复制到：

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

## 支持的事件

### 当前示例中使用的事件

| 事件名 | 触发时机 | 映射状态 |
|--------|---------|---------|
| SessionStart | 会话启动时 | idle |
| UserPromptSubmit | 用户提交提示词 | thinking |
| PreToolUse | 工具调用前 | thinking |
| PostToolUse | 工具调用后 | idle |
| PermissionRequest | 请求权限确认 | approval |
| Stop | 会话停止 | idle |

### 完整的官方事件列表

**分类：**
- **Session 生命周期**: SessionStart, Stop
- **Tool 执行**: PreToolUse, PostToolUse
- **用户交互**: UserPromptSubmit, PermissionRequest
- **错误处理**: ❌ 无官方支持（[GitHub Issue #22774](https://github.com/openai/codex/issues/22774) 正在追踪）

⚠️ **注意：** Codex 当前不提供专门的错误生命周期 Hook（如 `ProviderError`、`ToolExecutionFailure`）。如需错误状态反馈，建议：
- 在 Vibe Light 服务端实现超时检测（thinking 状态持续30秒无新事件则切换为 error）
- 关注 GitHub Issue #22774 的进展

### 自定义扩展示例

虽然当前6个事件已全部使用，未来如果需要添加新事件：

```json
{
  "hooks": {
    "YourCustomEvent": [{
      "hooks": [{
        "type": "command",
        "command": "python3 ~/.codex/vibe-light/hook.py <status> codex"
      }]
    }]
  }
}
```

其中 `<status>` 可以是：`idle`, `thinking`, `approval`, `error`

## 验证测试

确认配置生效后，在 Codex 中进行任何操作（如提交提示词、等待权限确认），Vibe Light 应自动切换状态。

## 故障排查

### Hook 未触发

1. 检查 Vibe Light 是否启动（端口3030）
2. 检查 hook.py 路径是否正确
3. 在 Codex 中运行 `/hooks` 确认命令已信任
4. 手动测试：`python3 ~/.codex/vibe-light/hook.py thinking codex`

### 配置未生效

- 确认 `~/.codex/hooks.json` 文件格式正确
- 查看 `~/.codex/config.toml` 的 `[hooks.state]` 部分，确认 hooks 已被信任
- 重启 Codex 后重新运行 `/hooks` 命令