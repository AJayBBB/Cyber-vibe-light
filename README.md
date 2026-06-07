# Cyber Vibe Light

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![uTools](https://img.shields.io/badge/uTools-v4.0+-green.svg)](https://u.tools/)
[![Platform](https://img.shields.io/badge/Platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey.svg)]()

Cyber Vibe Light 是一个面向 AI 编程工作流的 uTools 桌面氛围灯插件。它监听来自 Codex、Claude Code、OpenCode 等工具的本地 Hook 事件，并把 AI Agent 的状态映射为屏幕四周的发光灯带和一个小型悬浮状态栏。

当 Agent 正在思考、等待授权、回到空闲或出现错误时，你可以直接从桌面光效看到当前状态，不需要频繁切换窗口确认。

![](img/Snipaste_2026-06-07_22-27-39.png)

## 功能亮点

- 基于 uTools 透明置顶窗口实现桌面四边灯带
- 中间悬浮状态栏支持悬停展开、拖拽移动和一键关闭
- 本地 HTTP Hook 接收地址：`http://127.0.0.1:3030/hook`
- 内置四种状态：`idle`、`thinking`、`approval`、`error`
- 为 Codex、Claude Code、OpenCode 提供独立 Provider 配色
- 灯带厚度支持 `5px` 到 `30px` 调整
- 支持纯色常亮、氛围呼吸灯、环绕高光三种灯效模式
- 内置 Codex Hooks 示例和 Python 本地联调脚本

## 效果演示

![Vibe Light Demo](docs/demo.gif)


![](img/Snipaste_2026-06-07_22-31-07.png)

> 🎬 **演示 GIF**：展示所有四种状态（idle/thinking/approval/error）的灯带和状态栏效果循环

**你将看到：**
- **Idle**（蓝色光效）：Agent 就绪，等待指令
- **Thinking**（粉色光效）：正在处理你的请求
- **Approval**（绿色光效）：需要你的授权或输入
- **Error**（红色闪烁）：出现错误

## 工作原理

```mermaid
flowchart LR
  A["AI 工具 Hook 事件"] --> B["POST /hook"]
  B --> C["Vibe Light 本地接收器"]
  C --> D["归一化 Provider 与状态"]
  D --> E["屏幕边缘灯带窗口"]
  D --> F["中间悬浮状态栏"]
```

插件接收灵活的 JSON payload。状态可从 `status`、`event`、`type`、`phase`、`action`、`payload`、`detail`、`context` 等字段推断；Provider 可从 `provider`、`source.app`、`source.sender`、`client`、`tool` 等字段推断。

![](img/Snipaste_2026-06-07_22-28-54.png)

## 视觉状态

| 状态 | 含义 | 默认表现 |
| --- | --- | --- |
| `idle` | 已完成、停止、待机 | 显示空闲色 |
| `thinking` | 运行中、处理中、流式输出中 | 显示思考色 |
| `approval` | 等待输入、权限确认、人工确认 | 显示输入/审批色 |
| `error` | 失败、拒绝、异常、严重错误 | 闪烁报错色 |

常见关键词会自动归类：

| 输入关键词 | 映射状态 |
| --- | --- |
| `thinking`、`processing`、`running`、`working`、`streaming` | `thinking` |
| `approval`、`permission`、`requires_action`、`needs_input` | `approval` |
| `error`、`failed`、`denied`、`exception`、`fatal` | `error` |
| `idle`、`done`、`completed`、`success`、`stop` | `idle` |

## 安装方式

1. 安装 [uTools](https://u.tools/)。
2. 打开 uTools 开发者工具。
3. 将本仓库目录添加为本地插件。
4. 确认目录下包含以下文件：

```text
plugin.json
index.html
preload.js
logo.png
```

5. 在 uTools 中使用以下任一命令打开插件：

```text
Vibe Light
Vibe Code
氛围灯编程
桌面灯带
```

1. 在设置面板点击启动按钮。插件会创建四边灯带、显示悬浮状态栏，并启动本地 Hook 服务。

## 快速测试 Hook

插件启动后，可以发送一条测试事件：

```bash
curl -s -X POST http://127.0.0.1:3030/hook \
  -H 'Content-Type: application/json' \
  -d '{"provider":"codex","status":"thinking","event":"UserPromptSubmit"}'
```

预期返回：

```json
{
  "ok": true,
  "received": "thinking",
  "mappedStatus": "thinking"
}
```

如果 JSON 格式错误或 payload 无法解析，插件会映射为 `error` 状态并返回 `400`。

## Codex Hooks

仓库内置了 Codex Hooks 示例：

```text
examples/codex/hooks.json
```

示例会把常见 Codex 事件映射到 Vibe Light 状态：

| Codex Hook | Vibe Light 状态 |
| --- | --- |
| `UserPromptSubmit` | `thinking` |
| `PreToolUse` | `thinking` |
| `PermissionRequest` | `approval` |
| `Stop` | `idle` |

使用前先启动 Vibe Light，然后复制或按需改造示例配置，接入你的本地 Codex 环境。

## 支持的 AI 工具

Vibe Light 通过 Hook 事件支持多个 AI 编程助手：

| 工具 | 状态 | Hook 类型 | 配置文件 | 示例 |
|------|------|-----------|----------|------|
| **Codex** | ✅ 已验证 | Command | `~/.codex/hooks.json` | [查看](examples/codex/) |
| **Claude Code** | ✅ 已验证 | Command/HTTP | `~/.claude/settings.json` | [查看](examples/claude_code/) |
| **OpenCode** | ✅ 已验证 | TypeScript 插件 | `~/.config/opencode/plugins/` | [查看](examples/opencode/) |
| **Gemini** | ⚠️ Beta | Command | `~/.gemini/settings.json` | [查看](examples/gemini/) |
| **OpenClaw** | ⚠️ Beta | TypeScript Handler | `~/.openclaw/hooks/` | [查看](examples/openclaw/) |
| **Hermes** | ⚠️ Beta | YAML Command | `~/.hermes/config.yaml` | [查看](examples/hermes/) |

### 快速配置示例

<details>
<summary><b>Claude Code</b></summary>

在 `~/.claude/settings.json` 中添加：

```json
{
  "hooks": {
    "UserPromptSubmit": [{
      "hooks": [{
        "type": "command",
        "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"claude_code\",\"status\":\"thinking\"}' || true"
      }]
    }],
    "PermissionRequest": [{
      "hooks": [{
        "type": "command",
        "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"claude_code\",\"status\":\"approval\"}' || true"
      }]
    }],
    "Stop": [{
      "hooks": [{
        "type": "command",
        "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"claude_code\",\"status\":\"idle\"}' || true"
      }]
    }]
  }
}
```

完整指南：[examples/claude_code/README.md](examples/claude_code/)

</details>

<details>
<summary><b>OpenCode</b></summary>

创建 `~/.config/opencode/plugins/vibe-light.ts`：

```typescript
import { Plugin } from 'opencode';

export default {
  name: 'vibe-light',
  hooks: {
    'session:start': async () => {
      await fetch('http://127.0.0.1:3030/hook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'opencode', status: 'thinking' })
      });
    },
    'session:end': async () => {
      await fetch('http://127.0.0.1:3030/hook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'opencode', status: 'idle' })
      });
    }
  }
} as Plugin;
```

完整指南：[examples/opencode/README.md](examples/opencode/)

</details>

<details>
<summary><b>其他工具</b></summary>

- **Gemini**: [examples/gemini/README.md](examples/gemini/)
- **OpenClaw**: [examples/openclaw/README.md](examples/openclaw/)
- **Hermes**: [examples/hermes/README.md](examples/hermes/)

</details>

**找不到你的工具？** Vibe Light 接受任何发送到 `http://127.0.0.1:3030/hook` 的 HTTP POST 请求（JSON payload）。详见下方 [Payload 格式](#payload-格式)。

## Python 联调脚本

正常使用时，插件自身就是 Hook 接收端。Python 脚本主要用于调试 payload 和验证协议。

发送一条生成的状态事件：

```bash
python3 scripts/send_hook.py --status thinking
```

发送指定 Provider 的事件：

```bash
python3 scripts/send_hook.py --status approval --provider claude_code
```

发送样例 payload：

```bash
python3 scripts/send_hook.py --payload-file examples/hook_payloads/error.json
```

按顺序演示状态切换：

```bash
python3 scripts/demo_sequence.py --provider opencode --delay 1.2
```

只打印 payload、不发送请求：

```bash
python3 scripts/send_hook.py --status idle --print-only
```

## Payload 格式

推荐 payload 示例：

```json
{
  "version": "2026-06-04",
  "event": "status_changed",
  "status": "thinking",
  "timestamp": "2026-06-04T03:00:00Z",
  "message": "Codex is working",
  "source": {
    "app": "codex",
    "sender": "local-hook",
    "transport": "http"
  },
  "context": {
    "session_id": "demo-session",
    "sequence": 1
  },
  "payload": {
    "phase": "processing",
    "progress_text": "Generating patch"
  }
}
```

支持的状态值：

```text
idle
thinking
approval
error
```

推荐的 Provider 值：

```text
codex
claude_code
opencode
```

## 项目结构

```text
.
├── plugin.json                  # uTools 插件清单
├── index.html                   # 主设置面板
├── renderer.js                  # 设置面板 UI 逻辑
├── preload.js                   # uTools/Electron 桥接层
├── lib/
│   ├── constants.js             # 默认配置、状态、Provider、通信频道
│   ├── state.js                 # 运行状态与订阅通知
│   ├── server.js                # 本地 HTTP Hook 服务
│   ├── windows.js               # 灯带窗口与状态栏窗口管理
│   ├── ipc.js                   # 父子窗口消息通信
│   └── utils.js                 # 配置清洗与 payload 映射
├── overlay.*                    # 边缘灯带窗口 UI
├── toolbar.*                    # 中间悬浮状态栏 UI
├── examples/
│   ├── codex/hooks.json         # Codex Hook 示例
│   └── hook_payloads/*.json     # 样例 payload
├── scripts/                     # Python 调试工具
├── tests/                       # Python 单元测试
└── docs/hook-testing.md         # Hook 联调说明
```

## 开发

这是一个静态 uTools 插件壳层，没有前端构建步骤。

运行占位检查：

```bash
npm run check
```

运行 Python 单元测试：

```bash
python3 -m unittest discover -s tests -p "test_*.py"
```

## 故障排查

### 插件无法启动

**检查 uTools 版本**：Vibe Light 需要 uTools v4.0+

```bash
# 在 uTools 中：帮助 → 关于 uTools
```

**验证插件文件**：确保目录包含：
- `plugin.json`
- `index.html`
- `preload.js`
- `logo.png`

**查看开发者工具**：打开 uTools 开发者工具 → Console 标签页查看错误

---

### Hook 服务器无响应

**手动测试服务器**：
```bash
curl -v -X POST http://127.0.0.1:3030/hook \
  -H 'Content-Type: application/json' \
  -d '{"status":"thinking"}'
```

如果显示 `Connection refused`：
- 服务器未运行 → 在设置面板点击"启动"
- 端口 3030 被占用 → 检查是否有其他服务使用此端口

如果显示 `404 Not Found`：
- 端点路径错误 → 确保路径是 `/hook`（不是 `/hooks` 或 `/api/hook`）

---

### 边缘灯带不显示

**macOS**：授予屏幕录制权限
```
系统设置 → 隐私与安全性 → 屏幕录制 → 启用 uTools
```

**Windows/Linux**：确保你的 uTools 版本支持 `createBrowserWindow`

**尝试重启**：停止插件 → 完全关闭 uTools → 重新打开 → 启动插件

---

### 状态不更新

**检查 Hook 格式**：
```json
{
  "status": "thinking",         // ✅ 正确
  "provider": "claude_code"     // 可选但推荐
}
```

**常见错误**：
```json
{
  "state": "thinking"   // ❌ 错误的键名（应使用 "status" 而非 "state"）
}
```

**验证 payload 到达服务器**：查看设置面板 → "最近动作"区域显示接收到的事件

---

### Python 脚本失败

**检查 Python 版本**：
```bash
python3 --version  # 需要 3.6+
```

**确保服务器运行**：先启动 Vibe Light，然后再运行脚本

**检查网络**：某些企业网络会阻止本地回环连接

---

仍有问题？查看 [examples/](examples/) 中的可用配置。

## 常见问题

**问：Vibe Light 能在没有 uTools 的情况下工作吗？**  
答：不能。它需要 uTools/Electron API 来创建透明窗口。

**问：可以同时使用多个 AI 工具吗？**  
答：可以！每个工具发送自己的 `provider` 字段，Vibe Light 会相应切换颜色。

**问：为什么使用端口 3030？**  
答：默认选择是为了避免与常见开发服务器（3000、8080 等）冲突。你可以在设置中更改。

**问：我的数据会被发送到哪里？**  
答：不会。所有处理都是本地的（127.0.0.1）。任何内容都不会离开你的电脑。

**问：可以自定义颜色吗？**  
答：目前限于预设的 Provider 主题。自定义主题计划在 v0.2.0 中推出。

**问：支持 Windows/Linux 吗？**  
答：支持，前提是你的 uTools 版本支持 `createBrowserWindow`。主要在 macOS 上测试。

**问：支持多显示器吗？**  
答：支持，但目前跟随鼠标光标所在的显示器。独立控制将在 v0.2.0 推出。

## 当前边界

- 真实桌面灯带依赖 uTools/Electron 的 `createBrowserWindow`。
- 直接打开 `index.html` 只能看到设置面板的降级状态。
- 暂未实现高级鉴权，默认只监听 `127.0.0.1`。
- 多显示器策略目前跟随鼠标所在显示器。
- Hook 层目前以兼容性为优先，后续可在正式 Vibe Hook schema 确定后调整。


## 许可证

Apache-2.0。详见 [LICENSE](LICENSE)。

## 致谢

特别感谢：
- [uTools](https://u.tools/) 提供桌面插件平台
- 所有 AI 编程工具创建者（Codex、Claude Code、OpenCode、Gemini、OpenClaw、Hermes）提供 Hook 支持
- 贡献者和 Beta 测试者

---

**用 ❤️ 为 AI 驱动的编程工作流打造**
