#!/usr/bin/env python3
"""
browser-use Agent 封装 — AI 驱动的 Web 自动化
用法: python3 browser-use-agent.py "Task description"
"""
import asyncio
import os
import sys
from pathlib import Path

# 添加项目根目录到 Python 路径
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

try:
    from browser_use import Agent, Browser
    from browser_use import ChatBrowserUse
except ImportError:
    print("ERROR: browser-use not installed. Run: uv add browser-use")
    sys.exit(1)


async def run_agent_task(task: str, use_cloud: bool = False) -> dict:
    """运行 browser-use Agent 任务"""
    browser = Browser(use_cloud=use_cloud)
    
    # 获取 API key
    api_key = os.getenv("BROWSER_USE_API_KEY")
    if not api_key and use_cloud:
        print("WARNING: BROWSER_USE_API_KEY not set, falling back to local")
        use_cloud = False
    
    if use_cloud and api_key:
        llm = ChatBrowserUse(api_key=api_key)
    else:
        # 使用本地模式（需要自己安装 Chromium）
        try:
            from browser_use import ChatAnthropic
            llm = ChatAnthropic(model="claude-sonnet-4-6")
        except Exception as e:
            return {"ok": False, "error": f"LLM not available: {e}"}
    
    agent = Agent(task=task, llm=llm, browser=browser)
    result = await agent.run()
    await browser.close()
    
    return {"ok": True, "result": result}


def main():
    if len(sys.argv) < 2:
        print("Usage: browser-use-agent.py <task>")
        print("Example: browser-use-agent.py 'Go to Google and search for AI news'")
        sys.exit(1)
    
    task = " ".join(sys.argv[1:])
    print(f"Running task: {task}")
    
    result = asyncio.run(run_agent_task(task))
    print(result)


if __name__ == "__main__":
    main()
