# Gemini CLI Hook 使用方式

## 放置位置

将 [settings.json](https://github.com/AJayBBB/Cyber-vibe-light/blob/main/vibe-light/examples/gemini/settings.json) 合并到 Gemini CLI settings 文件：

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
  "command": "python3 ~/.gemini/vibe-light/hook.py thinking gemini"
}
```

Gemini CLI 要求 hook 脚本 stdout 只能输出最终 JSON，示例中的 Python 脚本会静默失败，避免 Vibe Light 未启动时阻塞 Gemini。

示例已包含：

```json
{
  "hooksConfig": {
    "enabled": true,
    "notifications": true
  }
}
```

旧的 [hooks.json](https://github.com/AJayBBB/Cyber-vibe-light/blob/main/vibe-light/examples/gemini/hooks.json) 仅作为参考；主配置入口以 settings 文件为准。

## 支持的事件

### 当前示例中使用的事件

| 事件名 | 触发时机 | 映射状态 |
|--------|---------|---------|
| BeforeAgent | AI agent 开始前 | thinking |
| BeforeTool | 工具执行前 | thinking |
| Notification | 通知事件 | approval |
| AfterAgent | AI agent 完成后 | idle |

### 完整的官方事件列表

来源：[Gemini CLI Hooks Reference](https://geminicli.com/docs/hooks/reference/)

**分类：**
- **Agent 生命周期**: BeforeAgent, AfterAgent
- **Tool 执行**: BeforeTool, AfterTool
- **Session 生命周期**: SessionStart, SessionEnd, Stop

| 事件名 | 触发时机 | 推荐状态 | 当前使用 |
|--------|---------|---------|---------|
| SessionStart | 会话开始 | idle | ❌ |
| BeforeAgent | AI agent 开始前 | thinking | ✅ |
| BeforeTool | 工具执行前 | thinking | ✅ |
| AfterTool | 工具执行后 | idle | ❌ |
| AfterAgent | AI agent 完成后 | idle | ✅ |
| SessionEnd | 会话结束 | idle | ❌ |
| Stop | 停止操作 | idle | ❌ |

⚠️ **注意：** Gemini CLI 当前没有专门的错误事件。`Notification` 事件映射为 approval 状态。

### 自定义扩展示例

添加 AfterTool 事件以获得更精细的工具执行反馈：

```json
{
  "hooksConfig": {
    "enabled": true
  },
  "hooks": {
    "AfterTool": {
      "matcher": "*",
      "hooks": [
        {
          "type": "command",
          "command": "python3 ~/.gemini/vibe-light/hook.py idle gemini"
        }
      ]
    }
  }
}
```

添加完整生命周期事件：

```json
{
  "SessionStart": {
    "matcher": "*",
    "hooks": [{
      "type": "command",
      "command": "python3 ~/.gemini/vibe-light/hook.py idle gemini"
    }]
  },
  "SessionEnd": {
    "matcher": "*",
    "hooks": [{
      "type": "command",
      "command": "python3 ~/.gemini/vibe-light/hook.py idle gemini"
    }]
  }
}
```

需要错误灯效时，可以在外层错误处理脚本里发送：

```bash
python3 ~/.gemini/vibe-light/hook.py error gemini
```

## 验证测试

### 手动测试

使用 Python hook.py 脚本发送测试请求：

```bash
python3 ~/.gemini/vibe-light/hook.py thinking gemini
```

观察 Vibe Light 灯带是否变为粉色（thinking 状态）。

### 观察实际触发

在 Gemini CLI 中操作，观察以下场景：
- 提交新提示词 → BeforeAgent 触发 → 灯带变粉色
- 工具执行前 → BeforeTool 触发 → 保持粉色
- Agent 完成 → AfterAgent 触发 → 灯带变蓝色（idle）

## 故障排查

### Hook 未触发

1. 检查 Vibe Light 是否启动（端口3030）：
   ```bash
   curl http://127.0.0.1:3030/hook
   ```
2. 确认 `hooksConfig.enabled: true` 在 settings.json 中
3. 检查 settings.json 路径是否正确（`.gemini/settings.json` 或 `~/.gemini/settings.json`）
4. 验证 JSON 语法是否正确（使用 `jq` 工具检查）

### Gemini CLI 特定问题

**Q: matcher 参数是什么？**

A: `matcher: "*"` 表示匹配所有工具。可以指定特定工具名，如 `"bash"` 仅在 bash 工具执行时触发。

**Q: 为什么有些 Hook 不触发？**

A: 确认 Gemini CLI 版本支持该事件。参考[官方文档](https://geminicli.com/docs/hooks/)获取最新信息。

**Q: Hook 脚本失败会阻塞 Gemini CLI 吗？**

A: 不会。Python hook.py 设计为静默失败，即使 Vibe Light 未启动，Gemini CLI 也能继续执行。

## 参考资料

- [Gemini CLI Hooks Reference](https://geminicli.com/docs/hooks/reference/)
- [Gemini CLI Hooks Index](https://github.com/google-gemini/gemini-cli/blob/main/docs/hooks/index.md)
