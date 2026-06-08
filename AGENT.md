# Vibe Light uTools 插件

Vibe Light 是一个运行在 uTools 中的桌面氛围灯插件。它监听本地 AI 工具 Hook，把 `idle`、`thinking`、`approval`、`error` 四类状态映射成屏幕四周的灯带颜色、动效和中间悬浮状态栏。

当前工程可以直接放进 uTools 开发者工具联调，包含设置面板、四边透明置顶灯带、中间悬浮状态栏、本地 HTTP Hook 服务、Codex Hooks 示例、Python 联调脚本和产品展示页。

## 当前功能

- 符合 uTools 插件基础结构，入口文件为 `plugin.json`
- 主设置面板展示运行状态、Hook 地址、灯带厚度、灯效模式、Provider、最近动作和保存状态
- 通过 `preload.js` 暴露 `window.services`，并用 `utools.dbStorage` 持久化配置
- 使用 `uTools.createBrowserWindow` 创建四边透明置顶灯带窗口
- 使用独立 `toolbar.html` 创建中间悬浮状态栏，支持悬停展开、拖拽移动、点击关闭
- 支持 `5px - 30px` 灯带厚度，默认 `8px`
- 支持 `氛围呼吸灯`、`纯色常亮`、`环绕高光` 三种灯效模式
- 支持 `Codex`、`Claude Code`、`OpenCode`、`Gemini`、`Openclaw`、`Hermes` 六套 Provider 独立配色
- 每个 Provider 支持 `idle`、`thinking`、`approval/input`、`error` 四种状态颜色
- 本地监听 `http://127.0.0.1:3030/hook`，接收 `POST /hook`
- Hook payload 支持兼容映射，可从 `status`、`event`、`type`、`phase`、`action`、`payload`、`detail`、`context` 等字段中推断状态
- Provider 可从 `provider`、`source.app`、`source.sender`、`client`、`tool` 等字段中推断
- 提供 Codex、Claude Code、OpenCode、Gemini、Openclaw、Hermes Hook 示例配置：`examples/*`
- 提供 Python Hook 发送器、顺序演示脚本和单元测试
- 提供产品展示页 `site.html`

## 状态映射

Vibe Light 内部使用四种视觉状态：

| 状态 | 含义 | 默认行为 |
| --- | --- | --- |
| `idle` | 空闲、完成、停止 | 显示空闲色 |
| `thinking` | 思考、处理中、运行中 | 显示思考色 |
| `approval` | 等待输入、确认、权限请求 | 显示输入色 |
| `error` | 报错、失败、拒绝、异常 | 闪烁报错色 |

常见关键词会被自动归类，例如：

- `thinking`、`processing`、`running`、`working`、`streaming` -> `thinking`
- `approval`、`permission`、`requires_action`、`needs_input` -> `approval`
- `error`、`failed`、`denied`、`exception`、`fatal` -> `error`
- `idle`、`done`、`completed`、`success`、`stop` -> `idle`

## 目录结构

- `plugin.json`：uTools 插件清单
- `index.html` + `renderer.js`：主设置面板
- `preload.js`：uTools/Electron 服务桥，暴露 `window.services` 和子窗口通信桥
- `lib/state.js`：配置、运行状态和订阅通知
- `lib/server.js`：本地 HTTP Hook 接收服务
- `lib/windows.js`：四边灯带窗和中间悬浮状态栏管理
- `lib/ipc.js`：父子窗口 IPC 通信
- `lib/utils.js`：配置清洗、payload 归一化、窗口尺寸计算
- `overlay.html` + `overlay.js` + `overlay.css`：鼠标穿透灯带页
- `toolbar.html` + `toolbar.js` + `toolbar.css`：中间悬浮状态栏
- `examples/*`：Codex、Claude Code、OpenCode、Gemini、Openclaw、Hermes Hook 示例
- `docs/hook_payloads/*.json`：四种状态样例 payload
- `docs/scripts/*`：Python 联调脚本
- `tests/*`：Python 单元测试
- `docs/hook-testing.md`：Hook payload 和联调说明
- `site.html`：产品发布展示页

## 在 uTools 中加载

1. 安装并打开 uTools 与 uTools 开发者工具。
2. 在开发者工具中接入本地插件目录：`/Users/ajay13/project/trae/vibe_light`。
3. 确认目录下存在 `plugin.json`、`index.html`、`preload.js` 和 `logo.png`。
4. 打开插件后点击“启动”，插件会创建四边灯带窗和中间悬浮状态栏，并启动本地 Hook 服务。

说明：

- 中间状态栏默认缩小，悬停后展开。
- 拖动中间状态栏可以调整位置。
- 点击状态栏关闭按钮会停止监听并销毁所有悬浮窗。
- 面板配置会自动保存到 `utools.dbStorage`。
- 如果 Hook IP、端口或路径在监听中发生变化，服务会自动重启并使用新地址。

## Hook 调用

最小 payload：

```bash
curl -s -X POST http://127.0.0.1:3030/hook \
  -H 'Content-Type: application/json' \
  -d '{"provider":"codex","status":"thinking","event":"UserPromptSubmit"}'
```

返回示例：

```json
{
  "ok": true,
  "received": "thinking",
  "mappedStatus": "thinking"
}
```

错误 JSON 或无法解析的 payload 会映射到 `error` 状态，并返回 `400`。

## Codex Hooks 示例

仓库内置了 Codex Hooks 示例：

```text
examples/codex/hooks.json
```

它把常见事件映射为：

| Codex Hook | Vibe Light 状态 |
| --- | --- |
| `UserPromptSubmit` | `thinking` |
| `PreToolUse` | `thinking` |
| `PermissionRequest` | `approval` |
| `Stop` | `idle` |

示例里的命令会向 `http://127.0.0.1:3030/hook` 发送 JSON。使用前请先在插件面板点击”启动”。

## Hook 配置示例

本项目 `examples/` 目录包含各 AI 编程工具的完整 Hook 配置示例。

### 支持的 AI 工具

| 工具 | Hook 方式 | 配置文件 | 开启方式 |
|------|----------|---------|---------|
| **Codex** | Python 脚本 | `~/.codex/hooks.json` | `/hooks` 信任命令 |
| **Claude Code** | Python 脚本 | `~/.claude/settings.json` | 自动加载 |
| **Gemini CLI** | Python 脚本 | `~/.gemini/settings.json` | `hooksConfig.enabled: true` |
| **Hermes** | Python 脚本 | `~/.hermes/config.yaml` | `--accept-hooks` |
| **OpenCode** | TypeScript 插件 | `.opencode/plugins/` | `plugin` 数组配置 |
| **OpenClaw** | TypeScript Handler | `~/.openclaw/hooks/` | `openclaw hooks enable` |

### 配置方式

#### 使用 Python hook.py（推荐）

**优势：**
- ✅ 跨平台（macOS/Linux）
- ✅ 无需处理复杂的 shell 转义
- ✅ 配置简洁易读
- ✅ 零外部依赖（仅需 Python 3）

**适用于：** Codex、Claude Code、Gemini、Hermes

**配置示例：**

```json
{
  “hooks”: {
    “UserPromptSubmit”: [{
      “hooks”: [{
        “type”: “command”,
        “command”: “python3 ~/.codex/vibe-light/hook.py thinking codex”
      }]
    }]
  }
}
```

#### 使用 TypeScript 插件

**适用于：** OpenCode、OpenClaw

这些工具使用原生 TypeScript/JavaScript 插件系统，直接通过 `fetch()` 调用 HTTP API。

### 支持的事件数量

- **OpenCode**: 20+ 个事件（插件 SDK）
- **Gemini CLI**: 7 个事件
- **Hermes**: 8 个事件
- **OpenClaw**: 8-12 个事件
- **Claude Code**: 6+3 个事件
- **Codex**: 6 个事件

### 详细配置文档

各工具的完整事件列表、配置示例和故障排查：

- [Codex 配置指南](examples/codex/README.md) - 6 个官方事件
- [Claude Code 配置指南](examples/claude_code/README.md) - 6+3 个事件
- [Gemini CLI 配置指南](examples/gemini/README.md) - 7 个官方事件
- [Hermes 配置指南](examples/hermes/README.md) - 8 个官方事件
- [OpenCode 配置指南](examples/opencode/README.md) - 20+ 个插件事件
- [OpenClaw 配置指南](examples/openclaw/README.md) - 8-12 个 CLI 事件

完整安装指南：[examples/SETUP.md](examples/SETUP.md)

## Python 联调

插件自身启动后就是 Hook 接收端，正常联调不需要额外启动 Python Mock 服务。`mock_hook_server.py` 主要用于脱离 uTools 验证发送脚本。

单独启动 Python Mock 接收端：

```bash
cd /Users/ajay13/project/trae/vibe_light
python3 docs/scripts/demo_sequence.py --delay 1.5
```

发送单条测试事件：

```bash
cd /Users/ajay13/project/trae/vibe_light
python3 docs/scripts/send_hook.py --status thinking
```

指定 Provider：

```bash
cd /Users/ajay13/project/trae/vibe_light
python3 docs/scripts/send_hook.py --status approval --provider claude_code
```

发送样例 payload：

```bash
cd /Users/ajay13/project/trae/vibe_light
python3 docs/scripts/send_hook.py --payload-file docs/hook_payloads/error.json
```

按顺序演示状态切换：

```bash
cd /Users/ajay13/project/trae/vibe_light
python3 docs/scripts/demo_sequence.py --provider opencode --delay 1.2
python3 docs/scripts/demo_sequence.py --provider gemini --delay 1.2
```

只打印 payload、不发送请求：

```bash
cd /Users/ajay13/project/trae/vibe_light
python3 docs/scripts/send_hook.py --status idle --print-only
```

## 测试

运行 Python 单元测试：

```bash
cd /Users/ajay13/project/trae/vibe_light
python3 -m unittest discover -s tests -p "test_*.py"
```

`package.json` 当前没有构建步骤，仅保留静态检查占位：

```bash
npm run check
```

## 当前边界

- 真实桌面灯带依赖 uTools/Electron 的 `createBrowserWindow`，直接打开 `index.html` 只能看到面板降级状态。
- 还没有加入高级鉴权，多工具接入时建议只监听 `127.0.0.1`。
- 多显示器策略目前基于鼠标所在显示器创建灯带，还没有做跨屏幕分区控制。
- 还没有接入正式的 Vibe 官方 Hook schema，当前实现是兼容映射层。

更完整的 payload 约定、样例文件和联调说明见 `docs/hook-testing.md`。
