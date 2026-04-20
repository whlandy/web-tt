#!/usr/bin/env python3
"""
web-tt 学习 Playwright CLI 调研脚本
每5分钟由 cron 驱动，增量研究 + 简洁改进
"""
import subprocess
import json
import os
from datetime import datetime

WORKSPACE = "/Users/whl/.openclaw/workspace/skills/web-tt"
SKILLS_DIR = "/Users/whl/.openclaw/workspace/skills"
LOG_FILE = "/Users/whl/.openclaw/workspace/memory/web_tt_learn.log"

WEB_TT_SKILL = f"{WORKSPACE}/SKILL.md"

def log(msg):
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {msg}"
    print(line)
    with open(LOG_FILE, "a") as f:
        f.write(line + "\n")

def read_file(path):
    try:
        with open(path) as f:
            return f.read()
    except:
        return ""

def run(cmd, cwd=None):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True, cwd=cwd)
    return r.stdout + r.stderr

def main():
    log("=== 开始调研 Playwright CLI ===")

    web_tt = read_file(WEB_TT_SKILL)

    # 1. 获取 Playwright CLI 能力
    help_out = run("npx playwright --help")
    open_out = run("npx playwright open --help")
    screenshot_out = run("npx playwright screenshot --help")
    codegen_out = run("npx playwright codegen --help")
    trace_out = run("npx playwright show-trace --help")

    playwright_cli_cmds = []
    if "open" in help_out:
        playwright_cli_cmds.append("open(url) - 启动浏览器打开URL")
    if "codegen" in help_out:
        playwright_cli_cmds.append("codegen(url) - 录制操作生成Playwright代码")
    if "screenshot" in help_out:
        playwright_cli_cmds.append("screenshot(url, file) - 命令行截图")
    if "pdf" in help_out:
        playwright_cli_cmds.append("pdf(url, file) - 保存为PDF")
    if "show-trace" in help_out:
        playwright_cli_cmds.append("show-trace(trace) - _trace_viewer可视化")
    if "cr" in help_out:
        playwright_cli_cmds.append("cr/ff/wk - 指定浏览器打开")
    if "--viewport" in open_out or "--device" in open_out:
        playwright_cli_cmds.append("viewport/device模拟支持")

    log(f"Playwright CLI命令: {playwright_cli_cmds}")

    # 2. 找 web-tt 欠缺的能力
    gaps = []

    if "screenshot" not in web_tt.lower() or "playwright screenshot" not in web_tt.lower():
        if "screenshot" in help_out:
            gaps.append("web-tt无Playwright CLI screenshot集成")
    if "codegen" not in web_tt.lower():
        if "codegen" in help_out:
            gaps.append("web-tt无Playwright CLI codegen能力")
    if "pdf" not in web_tt.lower():
        if "pdf" in help_out:
            gaps.append("web-tt无Playwright CLI pdf能力")
    if "show-trace" not in web_tt.lower() and "trace" not in web_tt.lower():
        if "show-trace" in help_out:
            gaps.append("web-tt无trace viewer支持")
    if "viewport" not in web_tt.lower():
        if "--viewport" in open_out or "--device" in open_out:
            gaps.append("web-tt无viewport/device模拟")
    if "browser" in web_tt.lower() and "cr" not in web_tt.lower() and "ff" not in web_tt.lower():
        gaps.append("web-tt无Playwright CLI多浏览器指定(cr/ff/wk)")

    log(f"web-tt差距: {gaps}")

    # 3. 生成改进建议（每轮只做一个）
    suggestions = []

    if any("screenshot" in g for g in gaps):
        suggestions.append({
            "file": "SKILL.md",
            "desc": "集成Playwright CLI screenshot命令",
            "content": """

### Playwright CLI screenshot（命令行截图）

直接用 Playwright CLI 截图，无需写测试：

```bash
npx playwright screenshot <url> <output.png>
npx playwright screenshot --full-page <url> output.png
npx playwright screenshot --viewport 1920,1080 <url> desktop.png
```

优势：无需启动测试runner，一行命令完成截图，可混入shell脚本。
"""
        })

    elif any("codegen" in g for g in gaps):
        suggestions.append({
            "file": "SKILL.md",
            "desc": "增加Playwright CLI codegen使用说明",
            "content": """

### Playwright CLI codegen（录制生成代码）

```bash
npx playwright codegen <url>
# 打开浏览器，录制操作，自动生成Playwright测试代码
```

优势：零成本生成Page Object骨架代码，快速启动新页面测试。
"""
        })

    elif any("pdf" in g for g in gaps):
        suggestions.append({
            "file": "SKILL.md",
            "desc": "增加Playwright CLI pdf命令",
            "content": """

### Playwright CLI pdf（保存为PDF）

```bash
npx playwright pdf <url> <output.pdf>
npx playwright pdf --viewport 1920,1080 <url> report.pdf
```

适用场景：报告类页面存档、打印友好输出。
"""
        })

    elif any("trace" in g for g in gaps):
        suggestions.append({
            "file": "SKILL.md",
            "desc": "增加trace viewer使用说明",
            "content": """

### Playwright CLI show-trace（trace 可视化）

```bash
npx playwright show-trace <trace.zip>
# 打开 trace viewer UI，回放每一步操作、网络请求、console日志
```

结合 Playwright 测试的 `trace: { snapshots: true }` 配置使用。
"""
        })

    elif any("viewport" in g or "device" in g for g in gaps):
        suggestions.append({
            "file": "SKILL.md",
            "desc": "增加Playwright CLI viewport/device模拟",
            "content": """

### Playwright CLI viewport/device 模拟

```bash
npx playwright open --viewport 1920,1080 <url>
npx playwright open --device "iPhone 13" <url>
npx playwright open --color-scheme dark <url>
```

在 OpenClaw browser 工具中通过 `--viewport` 参数也可实现。
"""
        })

    # 4. 应用第一个建议
    if suggestions:
        sug = suggestions[0]
        log(f"应用改进: {sug['desc']}")
        with open(WEB_TT_SKILL) as f:
            content = f.read()
        content += sug["content"]
        with open(WEB_TT_SKILL, "w") as f:
            f.write(content)
        log(f"已修改 {WEB_TT_SKILL}")
    else:
        log("无新增改进建议")

    log("=== 调研完成 ===\n")

if __name__ == "__main__":
    main()
