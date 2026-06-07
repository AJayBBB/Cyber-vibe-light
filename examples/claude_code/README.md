# Claude Code Hook 使用方式

## macOS/Linux 用户

## 放置位置

将 [settings.json](settings.json) 中的 `hooks` 合并到任一 Claude Code settings 文件：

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
  "command": "python3 ~/.claude/vibe-light/hook.py thinking claude_code"
}
```

Claude Code 会在事件触发时把事件 JSON 通过 `stdin` 传给 command hook；这里不读取 stdin，只发送 Vibe Light 状态。

旧的 [hooks.json](hooks.json) 仅作为参考；官方主入口以 settings 文件为准。

## 支持的事件

### 当前示例中使用的事件

| 事件名 | 触发时机 | 映射状态 |
|--------|---------|---------|
| UserPromptSubmit | 用户提交提示词 | thinking |
| PreToolUse | 工具调用前 | thinking |
| PermissionRequest | 请求权限确认 | approval |
| Stop | 正常停止/完成 | idle |
| StopFailure | 停止失败 | error |
| PostToolUseFailure | 工具调用失败 | error |

### 推荐补充的事件

以下事件在 Codex 中存在，Claude Code 也应支持（建议验证后添加）：

| 事件名 | 触发时机 | 映射状态 | 验证状态 |
|--------|---------|---------|---------|
| SessionStart | 会话启动时 | idle | 待验证 |
| PostToolUse | 工具调用成功完成 | idle | 待验证 |
| SessionEnd | 会话结束时 | idle | 待验证 |

### 完整的官方事件列表

由于官方文档暂时无法访问，完整列表待补充。参考文档：<https://code.claude.com/docs/zh-TW/hooks>

**已知分类：**
- **Session 生命周期**: Stop, (SessionStart?), (SessionEnd?)
- **Tool 执行**: PreToolUse, PostToolUseFailure, (PostToolUse?)
- **用户交互**: UserPromptSubmit, PermissionRequest
- **错误处理**: StopFailure, PostToolUseFailure

### 自定义扩展示例

添加推荐的事件（以 SessionStart 为例）：

```json
{
  "hooks": {
    "SessionStart": [{
      "hooks": [{
        "type": "command",
        "command": "python3 ~/.claude/vibe-light/hook.py idle claude_code"
      }]
    }]
  }
}
```

**验证方法：**
1. 添加事件到 settings.json
2. 重启 Claude Code
3. 观察 Vibe Light 是否在会话启动时触发

## 故障排查

### 如何验证新事件是否可用

如果想测试某个事件名是否被 Claude Code 支持：

```json
{
  "hooks": {
    "TestEventName": [{
      "hooks": [{
        "type": "command",
        "command": "echo \"TestEventName triggered\" >> /tmp/claude_hook_test.log"
      }]
    }]
  }
}
```

观察日志文件，如果事件触发则说明该事件名有效。

### 常见问题

- **灯光不显示**：确认 Vibe Light 已在 uTools 中启动，并点击了"启动"按钮
- **Hook 脚本失败**：检查 Python 3 是否安装，hook.py 路径是否正确，端口 3030 是否被占用

---

官方文档：<https://code.claude.com/docs/en/hooks>
