#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Vibe Light Hook 发送脚本

用于从命令行发送 Hook 事件到 Vibe Light 服务器。
设计为 curl 的跨平台替代方案，支持 Windows、Linux、macOS。

使用方法：
    python3 hook.py <status> [provider]
    python3 hook.py thinking
    python3 hook.py thinking codex
    python3 hook.py approval claude_code

参数：
    status   - 状态名称: idle, thinking, approval, error
    provider - （可选）Provider 名称，默认为 'test'

环境变量：
    VIBE_LIGHT_URL      - Hook 服务器地址（默认: http://127.0.0.1:3030/hook）
    VIBE_LIGHT_PROVIDER - 默认 Provider（默认: test）

作者：Vibe Light Team
许可：MIT
"""

import json
import os
import sys
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError


# 默认配置
DEFAULT_HOOK_URL = "http://127.0.0.1:3030/hook"
DEFAULT_PROVIDER = "test"
DEFAULT_TIMEOUT = 3


def send_hook(status, provider=None, hook_url=None, timeout=DEFAULT_TIMEOUT):
    """
    发送 Hook 请求到 Vibe Light 服务器

    Args:
        status: 状态字符串 (idle/thinking/approval/error)
        provider: Provider 名称（默认从环境变量或使用 'test'）
        hook_url: Hook 服务器 URL（默认从环境变量或使用默认值）
        timeout: 请求超时时间（秒）

    Returns:
        bool: 发送成功返回 True，失败返回 False
    """
    # 读取环境变量或使用默认值
    if provider is None:
        provider = os.environ.get('VIBE_LIGHT_PROVIDER', DEFAULT_PROVIDER)

    if hook_url is None:
        hook_url = os.environ.get('VIBE_LIGHT_URL', DEFAULT_HOOK_URL)

    # 构造 payload
    payload = {
        "provider": provider,
        "status": status,
        "event": f"CLI_{status}"
    }

    try:
        # 构造 HTTP POST 请求
        data = json.dumps(payload).encode('utf-8')
        request = Request(
            hook_url,
            data=data,
            headers={'Content-Type': 'application/json'}
        )

        # 发送请求（静默模式）
        with urlopen(request, timeout=timeout) as response:
            return response.status == 200

    except (HTTPError, URLError, Exception):
        # 静默失败，符合 curl -s -o /dev/null 的行为
        return False


def print_usage():
    """打印使用说明"""
    print("用法: python3 hook.py <status> [provider]", file=sys.stderr)
    print("", file=sys.stderr)
    print("参数:", file=sys.stderr)
    print("  status   - 状态名称: idle, thinking, approval, error", file=sys.stderr)
    print("  provider - （可选）Provider 名称，默认为 'test'", file=sys.stderr)
    print("", file=sys.stderr)
    print("示例:", file=sys.stderr)
    print("  python3 hook.py thinking", file=sys.stderr)
    print("  python3 hook.py thinking codex", file=sys.stderr)
    print("  python3 hook.py approval claude_code", file=sys.stderr)
    print("", file=sys.stderr)
    print("环境变量:", file=sys.stderr)
    print("  VIBE_LIGHT_URL      - Hook 服务器地址", file=sys.stderr)
    print("  VIBE_LIGHT_PROVIDER - 默认 Provider", file=sys.stderr)


def main():
    """主函数"""
    # 解析命令行参数
    args = sys.argv[1:]

    if len(args) == 0:
        print_usage()
        sys.exit(1)

    status = args[0]
    provider = args[1] if len(args) > 1 else None

    # 验证状态名称
    valid_statuses = ['idle', 'thinking', 'approval', 'error']
    if status not in valid_statuses:
        print(f"错误: 无效的状态 '{status}'", file=sys.stderr)
        print(f"有效状态: {', '.join(valid_statuses)}", file=sys.stderr)
        sys.exit(1)

    # 发送 Hook（静默模式，不输出任何内容）
    send_hook(status, provider)

    # 始终返回成功（匹配 curl || true 的行为）
    sys.exit(0)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(130)  # 标准的 Ctrl+C 退出码
    except Exception:
        # 静默失败
        sys.exit(0)
