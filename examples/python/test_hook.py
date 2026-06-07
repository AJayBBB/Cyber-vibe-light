#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Vibe Light Hook 测试脚本

这是一个简单的交互式测试工具，用于手动触发 Vibe Light 的状态变化。
仅使用 Python 3 标准库，无需安装额外依赖。

使用方法：
    python3 test_hook.py

作者：Vibe Light Team
许可：MIT
"""

import json
import sys
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError


# Hook 服务器配置
HOOK_URL = "http://127.0.0.1:3030/hook"
PROVIDER = "test"

# 状态映射
STATUS_MAP = {
    "1": {"status": "idle", "label": "空闲", "desc": "AI 待机状态，蓝色灯带"},
    "2": {"status": "thinking", "label": "思考", "desc": "AI 正在处理，粉色灯带"},
    "3": {"status": "approval", "label": "等待输入", "desc": "等待用户确认，绿色灯带"},
    "4": {"status": "error", "label": "错误", "desc": "出现异常，红色灯带"},
}


def send_hook(status):
    """
    发送 Hook 请求到 Vibe Light 服务器

    Args:
        status: 状态字符串 (idle/thinking/approval/error)

    Returns:
        bool: 发送成功返回 True，失败返回 False
    """
    payload = {
        "provider": PROVIDER,
        "status": status,
        "event": "manual_test"
    }

    try:
        # 构造 HTTP POST 请求
        data = json.dumps(payload).encode('utf-8')
        request = Request(
            HOOK_URL,
            data=data,
            headers={'Content-Type': 'application/json'}
        )

        # 发送请求
        with urlopen(request, timeout=3) as response:
            if response.status == 200:
                return True
            else:
                print(f"⚠️  服务器返回状态码: {response.status}")
                return False

    except HTTPError as e:
        print(f"❌ HTTP 错误: {e.code} {e.reason}")
        return False
    except URLError as e:
        print(f"❌ 连接失败: {e.reason}")
        print(f"   请确保 Vibe Light 插件已启动并监听 {HOOK_URL}")
        return False
    except Exception as e:
        print(f"❌ 未知错误: {e}")
        return False


def print_menu():
    """打印菜单"""
    print("\n" + "="*60)
    print("🎨 Vibe Light Hook 测试工具")
    print("="*60)
    print("\n请选择要发送的状态：\n")

    for key, info in STATUS_MAP.items():
        print(f"  [{key}] {info['label']:<8} - {info['desc']}")

    print(f"\n  [q] 退出程序")
    print("\n" + "-"*60)


def main():
    """主函数"""
    print("\n🚀 启动 Vibe Light Hook 测试工具")
    print(f"📡 目标服务器: {HOOK_URL}")
    print(f"🔖 Provider: {PROVIDER}\n")

    # 主循环
    while True:
        try:
            print_menu()

            # 读取用户输入
            choice = input("\n👉 请输入选项 [1-4 或 q]: ").strip().lower()

            # 退出程序
            if choice in ['q', 'quit', 'exit']:
                print("\n👋 感谢使用，再见！\n")
                break

            # 验证输入
            if choice not in STATUS_MAP:
                print("\n⚠️  无效输入，请输入 1-4 或 q")
                continue

            # 获取状态信息
            status_info = STATUS_MAP[choice]
            status = status_info["status"]
            label = status_info["label"]

            # 发送 Hook
            print(f"\n📤 正在发送状态: {label} ({status})...")

            if send_hook(status):
                print(f"✅ 成功！灯带应显示为：{status_info['desc']}")
            else:
                print(f"⚠️  发送失败，请检查 Vibe Light 是否正在运行")

        except KeyboardInterrupt:
            print("\n\n👋 检测到 Ctrl+C，退出程序\n")
            break
        except EOFError:
            print("\n\n👋 输入结束，退出程序\n")
            break
        except Exception as e:
            print(f"\n❌ 发生错误: {e}")
            print("继续运行...\n")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"\n💥 程序异常退出: {e}\n")
        sys.exit(1)
