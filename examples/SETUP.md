# Vibe Light Hook 配置指南

本指南帮助你将 Vibe Light 集成到各种 AI 编程助手中。

## 前置准备

1. **安装并启动 Vibe Light 插件**
   - 在 uTools 中加载 Vibe Light 插件
   - 点击"启动"按钮，确保 Hook 服务器运行在 `http://127.0.0.1:3030/hook`

2. **安装 Python 3**
   - 确保系统已安装 Python 3.6 或更高版本
   - 检查：`python3 --version`

## 快速安装

### 方法 1：一键安装脚本（推荐）

```bash
# 克隆或下载 Vibe Light 仓库
cd /path/to/vibe_light/examples/python

# 为所有支持的 AI 工具安装 hook.py
./install.sh --all

# 或为特定工具安装
./install.sh codex
./install.sh claude_code
./install.sh gemini
./install.sh hermes
```

### 方法 2：手动安装

选择你使用的 AI 工具，按照对应章节操作。

---

## Codex

### 1. 复制 hook.py

```bash
mkdir -p ~/.codex/vibe-light
cp python/hook.py ~/.codex/vibe-light/
chmod +x ~/.codex/vibe-light/hook.py
```

### 2. 配置 Hooks

将 `codex/hooks.json` 的内容复制到 `~/.codex/hooks.json`：

```bash
cp codex/hooks.json ~/.codex/hooks.json
```

或手动编辑 `~/.codex/hooks.json`，添加以下内容：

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
    ],
    "PreToolUse": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.codex/vibe-light/hook.py thinking codex"
          }
        ]
      }
    ],
    "PermissionRequest": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.codex/vibe-light/hook.py approval codex"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.codex/vibe-light/hook.py idle codex"
          }
        ]
      }
    ]
  }
}
```

### 3. 启用 Hooks

在 Codex 中输入 `/hooks`，按提示信任并启用命令。

---

## Claude Code

### 1. 复制 hook.py

```bash
mkdir -p ~/.claude/vibe-light
cp python/hook.py ~/.claude/vibe-light/
chmod +x ~/.claude/vibe-light/hook.py
```

### 2. 配置 Hooks

编辑 `~/.claude/settings.json` 或 `.claude/settings.json`：

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.claude/vibe-light/hook.py thinking claude_code"
          }
        ]
      }
    ],
    "PreToolUse": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.claude/vibe-light/hook.py thinking claude_code"
          }
        ]
      }
    ],
    "PermissionRequest": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.claude/vibe-light/hook.py approval claude_code"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.claude/vibe-light/hook.py idle claude_code"
          }
        ]
      }
    ],
    "StopFailure": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.claude/vibe-light/hook.py error claude_code"
          }
        ]
      }
    ]
  }
}
```

### 3. 验证

重启 Claude Code，执行任意命令，观察灯带效果。

---

## Gemini

### 1. 复制 hook.py

```bash
mkdir -p ~/.gemini/vibe-light
cp python/hook.py ~/.gemini/vibe-light/
chmod +x ~/.gemini/vibe-light/hook.py
```

### 2. 配置 Hooks

编辑 `~/.gemini/settings.json`：

```json
{
  "hooksConfig": {
    "enabled": true,
    "notifications": true
  },
  "hooks": {
    "BeforeAgent": [
      {
        "matcher": "*",
        "hooks": [
          {
            "name": "vibe-light-thinking",
            "type": "command",
            "command": "python3 ~/.gemini/vibe-light/hook.py thinking gemini"
          }
        ]
      }
    ],
    "BeforeTool": [
      {
        "matcher": "*",
        "hooks": [
          {
            "name": "vibe-light-thinking",
            "type": "command",
            "command": "python3 ~/.gemini/vibe-light/hook.py thinking gemini"
          }
        ]
      }
    ],
    "Notification": [
      {
        "matcher": "*",
        "hooks": [
          {
            "name": "vibe-light-approval",
            "type": "command",
            "command": "python3 ~/.gemini/vibe-light/hook.py approval gemini"
          }
        ]
      }
    ],
    "AfterAgent": [
      {
        "matcher": "*",
        "hooks": [
          {
            "name": "vibe-light-idle",
            "type": "command",
            "command": "python3 ~/.gemini/vibe-light/hook.py idle gemini"
          }
        ]
      }
    ]
  }
}
```

---

## Hermes

### 1. 复制 hook.py

```bash
mkdir -p ~/.hermes/vibe-light
cp python/hook.py ~/.hermes/vibe-light/
chmod +x ~/.hermes/vibe-light/hook.py
```

### 2. 配置 Hooks

编辑 `~/.hermes/config.yaml`：

```yaml
hooks:
  on_session_start:
    - command: "python3 ~/.hermes/vibe-light/hook.py idle hermes"
      timeout: 5

  pre_llm_call:
    - command: "python3 ~/.hermes/vibe-light/hook.py thinking hermes"
      timeout: 5

  pre_tool_call:
    - matcher: ".*"
      command: "python3 ~/.hermes/vibe-light/hook.py thinking hermes"
      timeout: 5

  post_tool_call:
    - matcher: ".*"
      command: "python3 ~/.hermes/vibe-light/hook.py idle hermes"
      timeout: 5

  on_error:
    - command: "python3 ~/.hermes/vibe-light/hook.py error hermes"
      timeout: 5

hooks_auto_accept: false
```

### 3. 启用 Hooks

启动 Hermes 时添加参数：

```bash
hermes --accept-hooks
```

或设置环境变量：

```bash
export HERMES_ACCEPT_HOOKS=1
hermes
```

---

## OpenCode

OpenCode 使用 TypeScript 插件系统，不需要 hook.py。

### 配置方法

将 `opencode/plugins/vibe-light.ts` 复制到：

```bash
cp opencode/plugins/vibe-light.ts ~/.config/opencode/plugins/
```

或项目级：

```bash
cp opencode/plugins/vibe-light.ts .opencode/plugins/
```

参考：[opencode/README.md](opencode/README.md)

---

## OpenClaw

OpenClaw 使用 TypeScript Hook 系统，不需要 hook.py。

### 配置方法

复制整个 vibe-light 目录：

```bash
cp -r openclaw/vibe-light ~/.openclaw/hooks/
```

启用 Hook：

```bash
openclaw hooks enable vibe-light
openclaw hooks check
openclaw gateway restart
```

参考：[openclaw/README.md](openclaw/README.md)

---

## 测试 Hook 是否生效

### 方法 1：使用交互式测试工具

```bash
cd python
python3 test_hook.py
```

选择状态编号，观察灯带变化。

### 方法 2：手动触发 AI 操作

在对应的 AI 工具中执行任意命令，观察：

- 提交提示词时 → 灯带变为**粉色**（thinking）
- 等待权限确认时 → 灯带变为**绿色**（approval）
- 操作完成时 → 灯带变为**蓝色**（idle）
- 出现错误时 → 灯带变为**红色**（error）

---

## 故障排查

### Hook 没有触发

1. **检查 Vibe Light 是否启动**
   ```bash
   curl -X POST http://127.0.0.1:3030/hook \
     -H 'Content-Type: application/json' \
     -d '{"provider":"test","status":"thinking"}'
   ```
   灯带应变为粉色。

2. **检查 hook.py 路径**
   ```bash
   ls -la ~/.codex/vibe-light/hook.py
   ls -la ~/.claude/vibe-light/hook.py
   ```

3. **检查 Python 路径**
   ```bash
   which python3
   ```
   如果 `python3` 不在 PATH，使用绝对路径：
   ```json
   "command": "/usr/bin/python3 ~/.codex/vibe-light/hook.py thinking codex"
   ```

4. **检查 Hook 配置**
   - Codex: 确保在 CLI 中信任了 Hook 命令
   - Claude Code: 重启 CLI 使配置生效
   - Gemini: 确保 `hooksConfig.enabled` 为 `true`
   - Hermes: 启动时必须传 `--accept-hooks`

### Windows 用户

Windows 下使用 `python` 而非 `python3`：

```json
"command": "python C:\\Users\\YourName\\.codex\\vibe-light\\hook.py thinking codex"
```

注意路径使用双反斜杠 `\\` 或单正斜杠 `/`。

---

## 高级配置

### 自定义 Hook URL

如果 Vibe Light 运行在非默认端口：

```bash
export VIBE_LIGHT_URL="http://127.0.0.1:8080/hook"
```

或直接修改 `hook.py` 中的 `DEFAULT_HOOK_URL`。

### 添加更多事件

根据各 AI 工具支持的 Hook 事件，添加更多状态映射。参考各工具的 Hook 文档。

---

## 参考资源

- **示例配置**: 各子目录的 `hooks.json`
- **主项目文档**: `../README.md`
- **Python 工具**: [python/README.md](python/README.md)
- **Hook Payload 规范**: `../docs/hook-testing.md`（如存在）

---

## 许可证

MIT License
