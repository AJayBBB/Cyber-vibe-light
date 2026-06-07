# Vibe Light Hook 配置示例

本目录包含各 AI 编程工具的 Hook 配置示例，用于将 Vibe Light 桌面氛围灯集成到你的开发工作流中。

## 快速开始

📖 **[完整安装指南](SETUP.md)** — 一步步指导如何为各个 AI 工具配置 Hook

🐍 **[Python 工具集](python/README.md)** — 跨平台 Hook 脚本 + 交互式测试工具

## 支持的 AI 工具

| 工具 | Hook 方式 | 配置文件 | 开启方式 |
|------|----------|---------|---------|
| **Codex** | Python 脚本 | `~/.codex/hooks.json` | `/hooks` 信任命令 |
| **Claude Code** | Python 脚本 | `~/.claude/settings.json` | 自动加载 |
| **Gemini CLI** | Python 脚本 | `~/.gemini/settings.json` | `hooksConfig.enabled: true` |
| **Hermes** | Python 脚本 | `~/.hermes/config.yaml` | `--accept-hooks` |
| **OpenCode** | TypeScript 插件 | `.opencode/plugins/` | `plugin` 数组配置 |
| **OpenClaw** | TypeScript Handler | `~/.openclaw/hooks/` | `openclaw hooks enable` |

## 配置方式对比

### 使用 Python hook.py（推荐）

**优势：**
- ✅ 跨平台（macOS/Linux）
- ✅ 无需处理复杂的 shell 转义
- ✅ 配置简洁易读
- ✅ 零外部依赖（仅需 Python 3）

**适用于：** Codex、Claude Code、Gemini、Hermes

**配置示例：**

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.codex/vibe-light/hook.py thinking codex"
          }
        ]
      }
    ]
  }
}
```

### 使用 TypeScript 插件

**适用于：** OpenCode、OpenClaw

这些工具使用原生 TypeScript/JavaScript 插件系统，直接通过 `fetch()` 调用 HTTP API，无需外部脚本。

参考：
- [opencode/README.md](opencode/README.md)
- [openclaw/README.md](openclaw/README.md)

## 目录结构

```
examples/
├── SETUP.md                    # 📖 完整安装指南
├── README.md                   # 本文件
├── python/
│   ├── hook.py                 # 🐍 跨平台 Hook 脚本
│   ├── test_hook.py            # 🧪 交互式测试工具
│   └── README.md               # Python 工具文档
├── codex/
│   ├── hooks.json              # Codex Hook 配置（Python 版）
│   └── README.md
├── claude_code/
│   ├── hooks.json              # Claude Code Hook 配置（Python 版）
│   ├── settings.json           # macOS/Linux 设置示例
│   └── README.md
├── gemini/
│   ├── hooks.json              # Gemini Hook 配置（Python 版）
│   ├── settings.json
│   └── README.md
├── hermes/
│   ├── hooks.json              # Hermes Hook 配置（Python 版）
│   └── README.md
├── opencode/
│   ├── plugins/
│   │   └── vibe-light.ts       # OpenCode TypeScript 插件
│   ├── opencode.json
│   └── README.md
└── openclaw/
    ├── vibe-light/
    │   ├── HOOK.md             # Hook 元数据
    │   └── handler.ts          # TypeScript Handler
    └── README.md
```

## 状态映射

所有配置都将 AI 工具的事件映射到 4 种视觉状态：

| 状态 | 颜色 | 触发时机 |
|------|------|---------|
| `idle` | 🔵 蓝色 | 会话开始、任务完成、停止 |
| `thinking` | 🟣 粉色 | 用户输入、AI 思考、工具调用 |
| `approval` | 🟢 绿色 | 等待权限确认、需要用户输入 |
| `error` | 🔴 红色 | 执行失败、网络异常 |

## 快速测试

### 1. 启动 Vibe Light

在 uTools 中：
1. 输入 `Vibe Light` 或 `氛围灯编程`
2. 点击"启动"按钮
3. 确认 Hook 服务器运行在 `http://127.0.0.1:3030/hook`

### 2. 测试连接

使用交互式测试工具：

```bash
cd python
python3 test_hook.py
```

或手动发送测试请求：

```bash
python3 python/hook.py thinking
python3 python/hook.py approval
python3 python/hook.py idle
```

### 3. 配置 AI 工具

按照 [SETUP.md](SETUP.md) 为你使用的 AI 工具配置 Hook。

## 技术细节

### Hook Payload 格式

所有 Hook 发送的 JSON payload 格式：

```json
{
  "provider": "codex",
  "status": "thinking",
  "event": "UserPromptSubmit"
}
```

**字段说明：**
- `provider` — AI 工具标识（codex/claude_code/gemini/hermes/opencode/openclaw）
- `status` — 视觉状态（idle/thinking/approval/error）
- `event` — 原始事件名称（供调试和日志使用）

### 支持的事件数量

各工具支持的 Hook 事件数量：

- **OpenCode**: 20+ 个事件（插件 SDK）
- **Gemini CLI**: 7 个事件
- **Hermes**: 8 个事件
- **OpenClaw**: 8-12 个事件
- **Claude Code**: 6+3 个事件
- **Codex**: 6 个事件

详细事件列表请参考各工具子目录的 README。

## 故障排查

### Hook 未触发

1. **检查 Vibe Light 是否启动**
   ```bash
   python3 python/hook.py thinking
   ```
   观察灯带是否变为粉色。

2. **检查 hook.py 路径**
   ```bash
   ls -la ~/.codex/vibe-light/hook.py
   ```

3. **检查 Python 路径**
   ```bash
   which python3
   ```

4. **查看各工具的特定要求**
   - Codex: 必须在 CLI 中信任 Hook 命令
   - Gemini: 必须启用 `hooksConfig.enabled`
   - Hermes: 启动时必须传 `--accept-hooks`

## 详细配置文档

各工具的完整事件列表、配置示例和故障排查：

- [Codex 配置指南](codex/README.md) - 6 个官方事件
- [Claude Code 配置指南](claude_code/README.md) - 6+3 个事件
- [Gemini CLI 配置指南](gemini/README.md) - 7 个官方事件
- [Hermes 配置指南](hermes/README.md) - 8 个官方事件
- [OpenCode 配置指南](opencode/README.md) - 20+ 个插件事件
- [OpenClaw 配置指南](openclaw/README.md) - 8-12 个 CLI 事件

## 相关资源

- **主项目文档**: [../README.md](../README.md)
- **安装指南**: [SETUP.md](SETUP.md)
- **Python 工具**: [python/README.md](python/README.md)
- **产品网站**: [../vibe_site/site.html](../vibe_site/site.html)

## 贡献

欢迎提交 Issue 和 Pull Request！

- 发现新的 AI 工具支持 Hook？
- 有更好的配置方案？
- 发现 Bug 或兼容性问题？

## 许可证

MIT License
