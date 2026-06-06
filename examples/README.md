以下是各 AI 编程工具 Hooks 支持情况的完整梳理，以及适配你灯带接口 http://127.0.0.1:3030/hook 的配置详情。

总体对比
表格



工具
支持 Hooks
配置文件位置
事件数量
Hook 类型
开启方式
Claude Code
✅
~/.claude/settings.json
27 个
command / http / prompt / agent
自动加载，首次需信任
Gemini CLI
✅
~/.gemini/settings.json
11 个
command
hooksConfig.enabled: true
OpenCode
✅
opencode.json + 插件目录
20+ 个
TypeScript/JS 插件
plugin 数组配置
OpenClaw
✅
~/.openclaw/hooks/<name>/
8 个
TypeScript handler
openclaw hooks enable
Hermes
✅
~/.hermes/config.yaml
10+ 个
shell command
--accept-hooks 或环境变量
Codex
✅
~/.codex/hooks.json
6 个
command
/hooks 信任

1. Claude Code
支持状态：✅ 完整支持，功能最丰富
配置文件位置
全局：~/.claude/settings.json
项目级：.claude/settings.json（可提交到 git）
项目本地：.claude/settings.local.json（不提交）
企业级：Managed policy（最高优先级）
支持的事件（27 个）
SessionStart, SessionEnd, PreToolUse, PostToolUse, PostToolUseFailure, PermissionRequest, SubagentStart, SubagentStop, PreCompact, UserPromptSubmit, Stop, Notification, Setup 等
Hook 类型
command：执行 shell 命令（最常用）
http：POST 到 HTTP 端点（2026 年 2 月新增）
prompt：用 LLM 评估决策
agent：派生子 agent 做深度验证
适配灯带的配置示例
JSON


{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup",
        "hooks": [
          {
            "type": "command",
            "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"claude\",\"status\":\"idle\",\"event\":\"SessionStart\"}' || true"
          }
        ]
      }
    ],
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"claude\",\"status\":\"thinking\",\"event\":\"UserPromptSubmit\"}' || true"
          }
        ]
      }
    ],
    "PreToolUse": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"claude\",\"status\":\"thinking\",\"event\":\"PreToolUse\"}' || true"
          }
        ]
      }
    ],
    "PermissionRequest": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"claude\",\"status\":\"approval\",\"event\":\"PermissionRequest\"}' || true"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"claude\",\"status\":\"idle\",\"event\":\"Stop\"}' || true"
          }
        ]
      }
    ]
  }
}

关键特性
matcher 过滤：可以精确匹配工具名，如 "Bash", "Write|Edit", "mcp__memory__.*"
可阻塞操作：PreToolUse 中退出码为 2 可阻止工具执行
环境变量：CLAUDE_PROJECT_DIR 指向项目根目录

2. Gemini CLI
支持状态：✅ 支持，配置相对简单
配置文件位置
~/.gemini/settings.json（全局）
项目级：.gemini/settings.json
支持的事件（11 个）
BeforeTool, AfterTool, BeforeAgent, AfterAgent, Notification, SessionStart, SessionEnd, PreCompress, BeforeModel, AfterModel, BeforeToolSelection
启用方式
在 settings.json 中确保：
JSON


{
  "hooksConfig": {
    "enabled": true
  }
}

适配灯带的配置示例
JSON


{
  "hooksConfig": {
    "enabled": true,
    "notifications": true
  },
  "hooks": {
    "SessionStart": [
      {
        "type": "command",
        "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"gemini\",\"status\":\"idle\",\"event\":\"SessionStart\"}' || true"
      }
    ],
    "BeforeTool": [
      {
        "type": "command",
        "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"gemini\",\"status\":\"thinking\",\"event\":\"BeforeTool\"}' || true"
      }
    ],
    "AfterTool": [
      {
        "type": "command",
        "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"gemini\",\"status\":\"idle\",\"event\":\"AfterTool\"}' || true"
      }
    ],
    "Notification": [
      {
        "type": "command",
        "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"gemini\",\"status\":\"approval\",\"event\":\"Notification\"}' || true"
      }
    ]
  }
}

关键特性
BeforeTool 可以阻塞工具调用
AfterTool 仅用于观察，不能阻塞或修改结果
每个 hook 通过 type: "command" 执行，接收 JSON payload  via stdin

3. OpenCode
支持状态：✅ 支持，但采用插件架构而非 JSON 配置
配置文件位置
全局配置：~/.config/opencode/opencode.json
项目配置：opencode.json
插件目录：~/.config/opencode/plugins/ 或 .opencode/plugin/
支持的事件（20+ 个）
Session 事件：session.created, session.deleted, session.idle, session.compacted, session.status, session.updated
Tool 事件：tool.execute.before, tool.execute.after
Message 事件：message.updated, message.removed, message.part.updated
Permission 事件：permission.asked, permission.replied, permission.updated
File 事件：file.edited, file.watcher.updated
LSP 事件：lsp.client.diagnostics, lsp.updated
Command 事件：command.executed
启用方式
在 opencode.json 中注册插件：
JSON


{
  "plugin": ["./plugins/vibe-light.ts"]
}

适配灯带的插件代码
创建文件 ~/.config/opencode/plugins/vibe-light.ts：
TypeScript


import type { Plugin } from "@opencode-ai/plugin"

export const VibeLightPlugin: Plugin = async ({ project, client }) => {
  const sendHook = async (status: string, event: string) => {
    await fetch("http://127.0.0.1:3030/hook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: "opencode", status, event })
    }).catch(() => {})
  }

  return {
    "session.created": async () => {
      await sendHook("idle", "session.created")
    },
    "message.updated": async (msg) => {
      if (msg.role === "user") {
        await sendHook("thinking", "message.updated")
      }
    },
    "tool.execute.before": async () => {
      await sendHook("thinking", "tool.execute.before")
    },
    "tool.execute.after": async () => {
      await sendHook("idle", "tool.execute.after")
    },
    "permission.asked": async () => {
      await sendHook("approval", "permission.asked")
    },
    "session.idle": async () => {
      await sendHook("idle", "session.idle")
    }
  }
}

export default VibeLightPlugin

关键特性
全 SDK 访问：插件可以调用 client.tools.call() 与 MCP 服务器交互
可修改参数：tool.execute.before 可以修改工具参数，tool.execute.after 可以处理结果
实验性 config-based hooks：也支持简化的 JSON 配置（file_edited, session_completed），但功能有限

4. OpenClaw
支持状态：✅ 支持，采用 HOOK.md + handler.ts 的插件架构
配置文件位置
Hook 目录：~/.openclaw/hooks/<hook-name>/（全局）或 <workspace>/hooks/<hook-name>/（工作区）
每个 Hook 必须包含：
HOOK.md（元数据 + 事件订阅）
handler.ts（处理逻辑）
支持的事件
command:new, command:reset, agent:bootstrap, gateway:startup, session 相关事件等
启用方式
bash


# 查看可用 hooks
openclaw hooks list

# 启用
openclaw hooks enable vibe-light

# 重启 gateway
openclaw gateway restart

适配灯带的 Hook 配置
步骤 1：创建目录和文件
bash


mkdir -p ~/.openclaw/hooks/vibe-light

步骤 2：创建 ~/.openclaw/hooks/vibe-light/HOOK.md
markdown


---
name: vibe-light
description: "Send status to Vibe Light hook server"
metadata:
  { "openclaw": { "emoji": "💡", "events": ["command:new", "command:reset", "agent:bootstrap"] } }
---

# Vibe Light Hook

Sends lifecycle events to the Vibe Light server at 127.0.0.1:3030.

步骤 3：创建 ~/.openclaw/hooks/vibe-light/handler.ts
TypeScript


const handler = async (event) => {
  const statusMap = {
    "command:new": "idle",
    "command:reset": "idle",
    "agent:bootstrap": "thinking"
  }
  
  const status = statusMap[event.action] || "idle"
  
  try {
    await fetch("http://127.0.0.1:3030/hook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        provider: "openclaw", 
        status, 
        event: `${event.type}:${event.action}` 
      })
    })
  } catch (e) {
    // 静默失败，不阻塞主流程
  }
}

export default handler

步骤 4：启用
bash


openclaw hooks enable vibe-light
openclaw hooks check

关键特性
CLI 管理：list, info, check, enable, disable, install（支持 npm 包分发）
资格检查：自动检查 bins, env, config 等前置条件
隔离性：Hook 错误不会崩溃 gateway

5. Hermes (NousResearch)
支持状态：✅ 支持，配置最简单直接
配置文件位置
~/.hermes/config.yaml（或 cli-config.yaml）
支持的事件
pre_tool_call, post_tool_call, pre_llm_call, subagent_stop, on_session_start 等
启用方式
三种方式（满足其一即可）：
CLI 启动时加 --accept-hooks 参数
设置环境变量 HERMES_ACCEPT_HOOKS=1
在 config.yaml 中设置 hooks_auto_accept: true
适配灯带的配置示例
在 ~/.hermes/config.yaml 中添加：
yaml


hooks:
  on_session_start:
    - command: "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"hermes\",\"status\":\"idle\",\"event\":\"on_session_start\"}' || true"
      timeout: 5
  
  pre_tool_call:
    - matcher: ".*"
      command: "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"hermes\",\"status\":\"thinking\",\"event\":\"pre_tool_call\"}' || true"
      timeout: 5
  
  post_tool_call:
    - matcher: ".*"
      command: "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"hermes\",\"status\":\"idle\",\"event\":\"post_tool_call\"}' || true"
      timeout: 5
  
  pre_llm_call:
    - command: "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"hermes\",\"status\":\"thinking\",\"event\":\"pre_llm_call\"}' || true"
      timeout: 5

hooks_auto_accept: false  # 首次使用时需要手动同意，设为 true 则自动接受

关键特性
YAML 配置：最简洁的配置方式
同意模型：每个 (event, command) 组合首次使用时需要用户批准，批准后写入 ~/.hermes/shell-hooks-allowlist.json
脚本编辑静默信任：修改脚本内容不会使同意失效（基于命令字符串而非文件哈希）
诊断命令：hermes hooks list, hermes hooks test, hermes hooks doctor, hermes hooks revoke

6. Codex（已确认）
支持状态：✅ 实验性支持，6 个事件
配置文件位置
~/.codex/hooks.json
支持的事件
SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, PermissionRequest, Stop
启用方式
在 Codex 中输入 /hooks 并信任命令。

给你的建议
如果你想让所有工具都接入同一个灯带接口，推荐采用以下策略：
Claude Code / Gemini / Hermes / Codex：这些工具都支持 command 类型的 hook，直接 curl 到你的 127.0.0.1:3030/hook 即可，配置方式类似。
OpenCode：需要写一个 TypeScript 插件，但功能最强大（可以修改参数、访问 SDK）。
OpenClaw：需要维护 HOOK.md + handler.ts 文件结构，适合通过 npm 分发 hook 包。
如果你的灯带服务端需要区分不同工具，可以在 payload 中通过 provider 字段识别（如 "claude", "gemini", "opencode", "openclaw", "hermes", "codex"）。
另外，Codex 的 Error 事件确实不存在，Claude Code 也没有专门的 Error hook，如果需要在网络/API 出错时改变灯带颜色，建议在服务端做心跳超时检测（如 30 秒无事件自动设为 error）。
