# Hermes Hook 使用方式

## 放置位置

将 [config.yaml](https://github.com/AJayBBB/Cyber-vibe-light/blob/main/vibe-light/examples/hermes/config.yaml) 中的 `hooks` 配置合并到 Hermes 配置文件：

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

旧的 [hooks.json](https://github.com/AJayBBB/Cyber-vibe-light/blob/main/vibe-light/examples/hermes/hooks.json) 仅作为参考，不作为 Hermes 主配置入口。

## 状态映射

- `on_session_start` -> `idle`
- `pre_llm_call` -> `thinking`
- `pre_tool_call` -> `thinking`
- `post_tool_call` -> `idle`
- `subagent_stop` -> `idle`

如果需要错误灯效，可在外层错误处理脚本中调用 `python3 ~/.hermes/vibe-light/hook.py error hermes`。

## 支持的事件

### 当前示例中使用的事件

当前 hooks.json 配置使用的事件名称为了与 Codex/Claude Code 保持一致性：

| 配置事件名 | 触发时机 | 映射状态 | 备注 |
|-----------|---------|---------|------|
| UserPromptSubmit | 用户提交提示词 | thinking | 通用命名 |
| PreToolUse | 工具调用前 | thinking | 通用命名 |
| PermissionRequest | 请求权限确认 | approval | 通用命名 |
| Stop | 停止操作 | idle | 通用命名 |
| Error | 错误发生 | error | 通用命名 |

### 完整的官方 Hermes 事件列表

来源：[Hermes Agent Hooks Documentation](https://hermes-agent.nousresearch.com/docs/user-guide/features/hooks)

Hermes 提供三种 Hook 系统：Gateway hooks、Plugin hooks、Shell hooks。以下是 **Gateway Event Hooks** 的完整事件列表：

**分类：**

- **Gateway 生命周期**: 
  - `gateway:startup` - Gateway 进程启动

- **Session 生命周期**: 
  - `session:start` - 新会话创建
  - `session:end` - 会话结束（reset 前）
  - `session:reset` - 用户运行 /new 或 /reset

- **Agent 执行**: 
  - `agent:start` - Agent 开始处理消息
  - `agent:step` - 工具调用循环的每次迭代
  - `agent:end` - Agent 完成处理

- **命令交互**: 
  - `command:*` - 任何斜杠命令执行（通配符）

| 事件名 | 触发时机 | 推荐状态 | Context 包含 |
|--------|---------|---------|-------------|
| gateway:startup | Gateway 启动 | idle | platforms |
| session:start | 新会话创建 | idle | platform, user_id, session_id |
| session:end | 会话结束 | idle | platform, user_id, session_key |
| session:reset | 重置会话 | idle | platform, user_id, session_key |
| agent:start | Agent 开始处理 | thinking | platform, user_id, message |
| agent:step | 工具调用迭代 | thinking | iteration, tool_names |
| agent:end | Agent 完成 | idle | message, response |
| command:* | 命令执行 | approval | command, args |

⚠️ **配置说明：** 
- Hermes 官方使用 `HOOK.yaml` + `handler.py` 方式配置 Gateway hooks
- 当前 Vibe Light 的 `hooks.json` 使用通用事件名称以保持跨工具一致性
- 如需使用官方事件名称，需要适配到 Hermes 的 YAML + Python handler 模式

### 自定义扩展示例

#### 使用 Hermes 官方 Gateway Hooks 方式

创建 `~/.hermes/hooks/vibe-light/` 目录：

**HOOK.yaml:**
```yaml
name: vibe-light
description: Send visual feedback to Vibe Light
events:
  - agent:start
  - agent:step
  - agent:end
  - command:*
```

**handler.py:**
```python
import httpx

async def handle(event_type: str, context: dict):
    # 映射 Hermes 事件到 Vibe Light 状态
    status_map = {
        "agent:start": "thinking",
        "agent:step": "thinking",
        "agent:end": "idle",
        "command:*": "approval",
    }
    
    status = status_map.get(event_type, "idle")
    
    async with httpx.AsyncClient() as client:
        await client.post(
            "http://127.0.0.1:3030/hook",
            json={
                "provider": "hermes",
                "status": status,
                "event": event_type,
                **context
            },
            timeout=2
        )
```

#### 添加更多官方事件

在 HOOK.yaml 中添加：
```yaml
events:
  - session:start
  - session:reset
  - gateway:startup
```

## 配置要点

### YAML 配置格式

Hermes 使用 `~/.hermes/config.yaml` 进行配置。Hook 相关配置：

```yaml
# Shell hooks 方式（通过 shell 脚本）
hooks:
  - event: agent:start
    script: ~/.hermes/hooks/vibe-light.sh
```

### --accept-hooks 参数

运行 Hermes 时自动接受 hooks：

```bash
hermes --accept-hooks
```

或在配置文件中设置：

```yaml
hooks_auto_accept: true
```

### Timeout 参数

Hook 执行超时设置（默认 5 秒）：

```yaml
hooks:
  - event: agent:start
    script: ~/.hermes/hooks/vibe-light.sh
    timeout: 10  # 秒
```

## 故障排查

### Hook 未触发

1. 检查 Vibe Light 是否启动（端口 3030）
2. 确认 Hook 目录结构：`~/.hermes/hooks/vibe-light/HOOK.yaml` + `handler.py`
3. 检查 handler.py 中的 `handle` 函数是否正确定义
4. 查看 Hermes 日志：`~/.hermes/logs/`
5. 确认 Hermes Gateway 模式运行（CLI 模式可能不触发 Gateway hooks）

### Handler 执行失败

- Hook 错误不会崩溃 agent（non-blocking）
- 检查 `~/.hermes/logs/hooks.log` 查看错误信息
- 确保 handler.py 的依赖已安装：`pip install httpx`

### 事件名称不匹配

- 当前 hooks.json 使用通用命名（UserPromptSubmit, PreToolUse）
- Hermes 官方事件使用 `:` 分隔符（agent:start, session:end）
- 选择一种方式并保持一致
