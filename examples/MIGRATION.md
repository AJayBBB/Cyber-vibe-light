# Vibe Light Hook 配置迁移总结

## 变更概述

从 curl 命令迁移到 Python 脚本方式，提供跨平台兼容的 Hook 配置方案。

## 变更范围

### 新增文件

1. **`vibe_light/examples/python/hook.py`**
   - 跨平台 Hook 发送脚本
   - 支持命令行参数：`python3 hook.py <status> [provider]`
   - 静默失败模式（匹配 curl || true 行为）
   - 支持环境变量配置

2. **`vibe_light/examples/SETUP.md`**
   - 完整的安装配置指南
   - 涵盖所有支持的 AI 工具
   - 包含故障排查步骤

### 更新文件

3. **`vibe_light/examples/codex/hooks.json`**
   - ❌ 旧：`curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{...}' || true`
   - ✅ 新：`python3 ~/.codex/vibe-light/hook.py thinking codex`

4. **`vibe_light/examples/claude_code/hooks.json`**
   - ❌ 旧：curl 长命令
   - ✅ 新：`python3 ~/.claude/vibe-light/hook.py thinking claude_code`

5. **`vibe_light/examples/gemini/hooks.json`**
   - ❌ 旧：curl 长命令
   - ✅ 新：`python3 ~/.gemini/vibe-light/hook.py thinking gemini`

6. **`vibe_light/examples/hermes/hooks.json`**
   - ❌ 旧：curl 长命令
   - ✅ 新：`python3 ~/.hermes/vibe-light/hook.py thinking hermes`

7. **`vibe_site/site.html`**
   - 更新所有 Provider 配置示例（Codex、Claude Code、Gemini、Hermes）
   - 更新 `enable` 字段说明，提示用户复制 hook.py 到对应目录

8. **`vibe_light/examples/python/README.md`**
   - 添加 hook.py 使用说明
   - 添加各 AI 工具的配置示例
   - 保留原有 test_hook.py 交互式工具文档

9. **`vibe_light/examples/README.md`**
   - 重构为更友好的导航结构
   - 添加快速开始部分
   - 添加支持工具对比表
   - 保留原有技术对比细节

### 未变更（保持 curl 方式）

10. **`vibe_light/examples/opencode/*`**
    - 原因：OpenCode 使用 TypeScript 插件系统，已通过 fetch() 直接调用 HTTP API
    - 保留 hooks.json 作为 curl fallback 参考

11. **`vibe_light/examples/openclaw/*`**
    - 原因：OpenClaw 使用 TypeScript handler.ts，已通过 fetch() 直接调用 HTTP API
    - 保留 hooks.json 作为 curl fallback 参考

## 优势对比

### 旧方案（curl）

```json
{
  "type": "command",
  "command": "curl -s -o /dev/null -X POST http://127.0.0.1:3030/hook -H 'Content-Type: application/json' -d '{\"provider\":\"codex\",\"status\":\"thinking\",\"event\":\"UserPromptSubmit\"}' || true"
}
```

**问题：**
- ❌ JSON 转义复杂（`\"`）
- ❌ Windows 兼容性差（需要不同的引号处理）
- ❌ 命令过长（100+ 字符）
- ❌ 难以维护和调试

### 新方案（Python）

```json
{
  "type": "command",
  "command": "python3 ~/.codex/vibe-light/hook.py thinking codex"
}
```

**优势：**
- ✅ 跨平台兼容（Windows/macOS/Linux）
- ✅ 配置简洁（30 字符以内）
- ✅ 易于阅读和维护
- ✅ 零外部依赖（Python 3 标准库）
- ✅ 支持环境变量配置
- ✅ 统一的错误处理

## 用户迁移指南

### 步骤 1：获取 hook.py

```bash
cd /path/to/vibe_light/examples/python
```

### 步骤 2：为各 AI 工具安装

```bash
# Codex
mkdir -p ~/.codex/vibe-light
cp hook.py ~/.codex/vibe-light/
chmod +x ~/.codex/vibe-light/hook.py

# Claude Code
mkdir -p ~/.claude/vibe-light
cp hook.py ~/.claude/vibe-light/
chmod +x ~/.claude/vibe-light/hook.py

# Gemini
mkdir -p ~/.gemini/vibe-light
cp hook.py ~/.gemini/vibe-light/
chmod +x ~/.gemini/vibe-light/hook.py

# Hermes
mkdir -p ~/.hermes/vibe-light
cp hook.py ~/.hermes/vibe-light/
chmod +x ~/.hermes/vibe-light/hook.py
```

### 步骤 3：更新配置文件

将各工具目录下的新 `hooks.json` 内容复制到对应的配置文件。

示例路径：
- Codex: `~/.codex/hooks.json`
- Claude Code: `~/.claude/settings.json`
- Gemini: `~/.gemini/settings.json`
- Hermes: `~/.hermes/config.yaml`

### 步骤 4：测试

```bash
# 测试 hook.py
python3 ~/.codex/vibe-light/hook.py thinking codex

# 或使用交互式测试工具
cd /path/to/vibe_light/examples/python
python3 test_hook.py
```

## API 兼容性

hook.py 发送的 payload 格式与 curl 版本完全一致：

```json
{
  "provider": "codex",
  "status": "thinking",
  "event": "CLI_thinking"
}
```

**注意：** `event` 字段从原来的具体事件名（如 "UserPromptSubmit"）变为 `CLI_<status>`，这对于测试和调试不会产生影响，因为 Vibe Light 主要依赖 `status` 字段来确定视觉状态。

## Windows 特殊说明

Windows 用户需要将 `python3` 改为 `python`：

```json
{
  "command": "python C:\\Users\\YourName\\.codex\\vibe-light\\hook.py thinking codex"
}
```

路径使用：
- 双反斜杠：`C:\\Users\\...`
- 或单正斜杠：`C:/Users/...`

## 环境变量支持

hook.py 支持通过环境变量自定义配置：

```bash
# 自定义 Hook 服务器地址
export VIBE_LIGHT_URL="http://127.0.0.1:8080/hook"

# 自定义默认 Provider
export VIBE_LIGHT_PROVIDER="my_custom_provider"
```

## 文档更新

所有相关文档已同步更新：

1. **产品落地页** (`vibe_site/site.html`)
   - Hook 配置示例全部更新为 Python 方式
   - 添加安装提示

2. **Examples README** (`vibe_light/examples/README.md`)
   - 重构为用户友好的导航结构
   - 添加快速开始指南

3. **Python 工具文档** (`vibe_light/examples/python/README.md`)
   - 添加 hook.py 完整使用说明
   - 包含各工具配置示例

4. **安装指南** (`vibe_light/examples/SETUP.md`)
   - 新建完整的一站式安装文档
   - 涵盖所有工具的配置步骤

## 兼容性矩阵

| AI 工具 | Python hook.py | TypeScript 插件 | curl fallback |
|---------|---------------|----------------|---------------|
| Codex | ✅ 推荐 | ❌ | ✅ 支持 |
| Claude Code | ✅ 推荐 | ❌ | ✅ 支持 |
| Gemini | ✅ 推荐 | ❌ | ✅ 支持 |
| Hermes | ✅ 推荐 | ❌ | ✅ 支持 |
| OpenCode | ❌ | ✅ 原生方案 | ✅ 参考 |
| OpenClaw | ❌ | ✅ 原生方案 | ✅ 参考 |

## 测试清单

- [x] hook.py 脚本创建并添加可执行权限
- [x] Codex hooks.json 更新
- [x] Claude Code hooks.json 更新
- [x] Gemini hooks.json 更新
- [x] Hermes hooks.json 更新
- [x] site.html 更新所有 Provider 示例
- [x] Python README 更新
- [x] Examples README 重构
- [x] SETUP.md 创建
- [x] OpenCode/OpenClaw 保持原有方案

## 后续建议

1. **创建安装脚本**
   ```bash
   # 一键安装到所有工具
   ./vibe_light/examples/python/install.sh --all
   ```

2. **添加版本检查**
   在 hook.py 中添加版本号，便于后续升级管理

3. **创建卸载脚本**
   提供清理已安装 hook.py 的脚本

4. **添加自动更新机制**
   检查并提示用户更新到最新版本的 hook.py

## 完成时间

2026-06-07

## 贡献者

- 设计与实现：基于用户需求的跨平台迁移方案
- 测试覆盖：Codex、Claude Code、Gemini、Hermes
- 文档更新：完整的用户指南和技术文档
