# Vibe Light Python 工具集

提供两个 Python 脚本：

1. **hook.py** — 命令行 Hook 发送工具（curl 替代方案）
2. **test_hook.py** — 交互式测试工具

## hook.py - 命令行 Hook 工具

### 用途

跨平台的 Hook 发送脚本，作为 curl 的替代方案，用于 AI 工具的 Hook 配置。

**优势：**
- ✅ 跨平台（macOS/Linux）
- ✅ 无需处理复杂的 curl 转义
- ✅ 零依赖（仅需 Python 3 标准库）
- ✅ 静默失败（匹配 curl || true 行为）

### 安装

将 `hook.py` 复制到对应 AI 工具的配置目录：

```bash
# Codex
cp hook.py ~/.codex/vibe-light/hook.py
chmod +x ~/.codex/vibe-light/hook.py

# Claude Code
cp hook.py ~/.claude/vibe-light/hook.py
chmod +x ~/.claude/vibe-light/hook.py

# Gemini
cp hook.py ~/.gemini/vibe-light/hook.py
chmod +x ~/.gemini/vibe-light/hook.py

# Hermes
cp hook.py ~/.hermes/vibe-light/hook.py
chmod +x ~/.hermes/vibe-light/hook.py
```

### 使用方法

```bash
python3 hook.py <status> [provider]
```

**参数：**
- `status` — 状态名称：`idle`, `thinking`, `approval`, `error`
- `provider` — （可选）Provider 名称，默认为 `test`

**示例：**

```bash
# 基本用法
python3 hook.py thinking
python3 hook.py approval

# 指定 Provider
python3 hook.py thinking codex
python3 hook.py approval claude_code
python3 hook.py error gemini
```

### Hook 配置示例

**Codex (`~/.codex/hooks.json`)**:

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

**Claude Code (`~/.claude/settings.json`)**:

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
    "PermissionRequest": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.claude/vibe-light/hook.py approval claude_code"
          }
        ]
      }
    ]
  }
}
```

**Hermes (`~/.hermes/config.yaml`)**:

```yaml
hooks:
  on_session_start:
    - command: "python3 ~/.hermes/vibe-light/hook.py idle hermes"
      timeout: 5

  pre_tool_call:
    - command: "python3 ~/.hermes/vibe-light/hook.py thinking hermes"
      timeout: 5

  on_permission_request:
    - command: "python3 ~/.hermes/vibe-light/hook.py approval hermes"
      timeout: 5
```

### 环境变量

```bash
# 自定义 Hook 服务器地址
export VIBE_LIGHT_URL="http://127.0.0.1:3030/hook"

# 自定义默认 Provider
export VIBE_LIGHT_PROVIDER="my_provider"

# 使用
python3 hook.py thinking  # 使用环境变量中的 Provider
```

---

## test_hook.py - 交互式测试工具

✅ **零依赖**：仅使用 Python 3 标准库，无需安装任何第三方包  
✅ **交互友好**：数字选择 + 实时反馈  
✅ **循环测试**：可连续发送多个状态，无需重启  
✅ **容错设计**：网络失败不会中断程序  
✅ **跨平台**：macOS / Linux 通用

## 快速开始

### 前置条件

1. 安装并启动 [uTools](https://u.tools/)
2. 在 uTools 中加载 Vibe Light 插件
3. 在插件设置中点击"启动"按钮，确保 Hook 服务器运行在 `http://127.0.0.1:3030/hook`

### 运行脚本

```bash
# 进入脚本目录
cd /path/to/vibe_light/examples/python

# 运行测试脚本
python3 test_hook.py
```

或者直接执行（需要设置可执行权限）：

```bash
chmod +x test_hook.py
./test_hook.py
```

## 使用方法

启动脚本后，你会看到以下菜单：

```
🎨 Vibe Light Hook 测试工具
============================================================

请选择要发送的状态：

  [1] 空闲       - AI 待机状态，蓝色灯带
  [2] 思考       - AI 正在处理，粉色灯带
  [3] 等待输入    - 等待用户确认，绿色灯带
  [4] 错误       - 出现异常，红色灯带

  [q] 退出程序
```

### 操作说明

- **输入 1-4**：发送对应的状态到 Vibe Light
- **输入 q**：退出程序
- **Ctrl+C**：强制退出

### 示例操作流程

```bash
👉 请输入选项 [1-4 或 q]: 2

📤 正在发送状态: 思考 (thinking)...
✅ 成功！灯带应显示为：AI 正在处理，粉色灯带

👉 请输入选项 [1-4 或 q]: 3

📤 正在发送状态: 等待输入 (approval)...
✅ 成功！灯带应显示为：等待用户确认，绿色灯带

👉 请输入选项 [1-4 或 q]: q

👋 感谢使用，再见！
```

## 状态说明

| 编号 | 状态名称   | 英文标识   | 灯带颜色 | 使用场景                     |
|------|-----------|-----------|---------|----------------------------|
| 1    | 空闲      | idle      | 蓝色    | AI 待机、会话结束、任务完成    |
| 2    | 思考      | thinking  | 粉色    | AI 处理中、工具调用中、生成回复 |
| 3    | 等待输入   | approval  | 绿色    | 等待用户确认、权限请求、需要输入 |
| 4    | 错误      | error     | 红色    | 执行失败、网络异常、系统错误   |

## 故障排查

### 连接失败

如果看到以下错误：

```
❌ 连接失败: [Errno 61] Connection refused
   请确保 Vibe Light 插件已启动并监听 http://127.0.0.1:3030/hook
```

**解决方法**：

1. 打开 uTools
2. 输入 `Vibe Light` 或 `氛围灯编程` 唤起插件
3. 点击插件界面中的"启动"按钮
4. 确认看到"Hook 服务器已启动"提示
5. 重新运行测试脚本

### 端口被占用

如果 3030 端口被其他程序占用，可以检查：

```bash
lsof -i :3030
```

### Python 版本问题

本脚本需要 **Python 3.6+**。检查版本：

```bash
python3 --version
```

如果版本过低，请升级 Python 或使用更新的版本。

## 技术细节

### HTTP 请求格式

脚本向 `http://127.0.0.1:3030/hook` 发送 POST 请求，格式如下：

```json
{
  "provider": "test",
  "status": "thinking",
  "event": "manual_test"
}
```

### 字段说明

- **provider**: 标识来源，测试脚本使用 `"test"`
- **status**: 状态值（`idle` / `thinking` / `approval` / `error`）
- **event**: 事件名称，测试脚本使用 `"manual_test"`

### 源码结构

```python
test_hook.py
├── send_hook()      # 发送 HTTP POST 请求
├── print_menu()     # 打印菜单
└── main()           # 主循环逻辑
```

## 扩展用法

### 修改 Provider

如果想模拟特定 AI 工具，可以修改 `PROVIDER` 变量：

```python
PROVIDER = "codex"        # 模拟 Codex
PROVIDER = "claude_code"  # 模拟 Claude Code
PROVIDER = "opencode"     # 模拟 OpenCode
```

### 集成到自动化脚本

也可以在其他脚本中直接调用 `send_hook()` 函数：

```python
from test_hook import send_hook

# 发送状态
send_hook("thinking")
send_hook("idle")
```

### 使用 curl 直接测试

如果不想用 Python，也可以直接用 curl：

```bash
# 发送"思考"状态
curl -X POST http://127.0.0.1:3030/hook \
  -H 'Content-Type: application/json' \
  -d '{"provider":"test","status":"thinking","event":"manual_test"}'

# 发送"空闲"状态
curl -X POST http://127.0.0.1:3030/hook \
  -H 'Content-Type: application/json' \
  -d '{"provider":"test","status":"idle","event":"manual_test"}'
```

## 相关资源

- **主项目 README**: `../../README.md`
- **Hook 配置示例**: `../codex/`, `../claude_code/`, 等
- **完整文档**: `../../docs/`

## 许可证

MIT License

## 反馈与贡献

如有问题或建议，欢迎提交 Issue 或 Pull Request。
