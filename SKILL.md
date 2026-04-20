---
name: web-tt
description: Web Testing Toolkit — 网页测试技能，支持 Smoke Test、交互测试、Page Object、Visual Regression 和 Accessibility Audit。触发场景：测试网页功能、QA 检查、端到端测试、页面验收。
---

# web-tt — Web Testing Toolkit

网页测试综合解决方案，涵盖功能测试、视觉回归、访问性检查。

## 🏗️ 四层测试架构（推荐）

```
┌─────────────────────────────────────────────────────┐
│  Layer 1: OpenClaw browser tool                     │
│  用途：人工触发、轻量探索、截图、一次性检查           │
│  优势：无需安装，随时可用                             │
│  劣势：无 test runner、无断言、不可重复              │
├─────────────────────────────────────────────────────┤
│  Layer 2: Playwright test runner ⭐（主力）          │
│  用途：CI/CD 主力、精确断言、可重复                  │
│  优势：完整断言、并行、trace viewer、codegen         │
│  劣势：selector 维护成本                            │
├─────────────────────────────────────────────────────┤
│  Layer 3: Midscene aiAct（备选）                    │
│  用途：不稳定 selector、复杂流程、探索性测试         │
│  优势：AI 自动理解页面，无需维护 selector            │
│  劣势：速度慢、有费用、不可精确断言                   │
├─────────────────────────────────────────────────────┤
│  Layer 4: browser-use Agent（AI 驱动自动化）⭐       │
│  用途：复杂端到端任务、复杂表单、多页面流程          │
│  优势：自然语言任务、浏览器操作自动完成              │
│  劣势：需要 AI API key、速度慢                     │
└─────────────────────────────────────────────────────┘
```

**使用决策**：
- 需要 CI/CD 精确测试 → Playwright（`npx playwright test`）
- 需要快速探索/截图 → OpenClaw browser（`browser navigate ...`）
- selector 不稳定/频繁变动 → Midscene aiAct
- 复杂多步骤任务（如"帮我填这个表格"）→ browser-use Agent

## 🚀 快速开始

```bash
# 1. 安装依赖
cd skills/web-tt
npm install
npx playwright install chromium

# 2. 配置环境变量
cp .env.example .env
# 填入 BASE_URL 等

# 3. 运行测试
npx playwright test                          # 全部测试
npx playwright test specs/smoke.spec.ts     # 冒烟测试
npx playwright test specs/api.spec.ts       # API 测试
npx playwright test specs/visual.spec.ts    # 视觉回归

# 4. 生成 baseline 截图（首次）
npx playwright test --update-snapshots

# 5. 查看报告
npx playwright show-report
```

## 核心架构

```
web-tt/
├── SKILL.md                    # 本文件
├── playwright.config.ts        # Playwright 配置（多浏览器/多视口）
├── package.json                # npm 依赖
├── .env.example                # 环境变量示例
├── pages/                      # Page Object（按页面封装）
├── specs/                      # Playwright 测试用例（真实可执行）
│   ├── smoke.spec.ts          # 冒烟测试
│   ├── interaction.spec.ts    # 交互测试
│   ├── visual.spec.ts        # 视觉回归
│   ├── a11y.spec.ts          # 访问性测试
│   └── api.spec.ts           # API 测试
├── utils/                      # 工具函数
│   ├── vitals.ts             # Web Vitals 采集
│   ├── axe-runner.ts         # axe-core 封装
│   ├── viewports.ts          # 视口配置
│   ├── mock-helpers.ts       # API Mock 辅助
│   └── midscene-helper.ts    # Midscene AI 封装
└── templates/                  # Page Object 模板
```

## 测试阶段

### Phase 1: Smoke Test（冒烟测试）

快速验证页面可用性，无问题后进入详细测试。

**Playwright 方式（推荐，CI 用）**：
```bash
# 运行冒烟测试
npx playwright test specs/smoke.spec.ts

# 查看 Web Vitals + Console errors
npx playwright test specs/smoke.spec.ts --reporter=list
```

**OpenClaw browser 方式（人工探索）**：
```bash
# 1. 导航 + console 检查
browser navigate <url>
browser snapshot

# 2. Console errors 检测
browser console

# 3. Core Web Vitals
# utils/vitals.ts 采集 LCP/CLS/INP

# 4. 网络请求检查
browser console --filter network
```

**验收标准：**
- Console 无 critical errors
- LCP < 2.5s, CLS < 0.1, INP < 200ms
- 关键资源无 4xx/5xx

### Phase 2: Interaction Test（交互测试）

验证用户关键路径。

```bash
# 认证流程
browser navigate <url>/login
browser act "fill email test@example.com"
browser act "fill password secret"
browser act "click submit"
browser wait --url "**/dashboard"

# 表单验证
browser navigate <url>/form
browser act "submit empty form"
# 验证错误提示出现
```

**Page Object 模式：**

```typescript
// pages/LoginPage.ts
export class LoginPage {
  constructor(private browser: BrowserTool) {}

  async goto() {
    await this.browser.navigate('/login');
  }

  async login(email: string, password: string) {
    await this.browser.act(`fill email ${email}`);
    await this.browser.act(`fill password ${password}`);
    await this.browser.act("click submit");
  }

  async expectError(message: string) {
    await this.browser.wait(`text ${message}`);
  }
}
```

### Phase 3: Visual Regression（视觉回归）

多视口截图，检测布局问题。

**Playwright 方式（推荐，自动化 baseline 对比）**：
```bash
# 运行视觉测试
npx playwright test specs/visual.spec.ts

# 首次生成 baseline 截图
npx playwright test specs/visual.spec.ts --update-snapshots

# 仅测视口布局（无需 baseline）
npx playwright test specs/visual.spec.ts --grep "Layout Checks"
```

**OpenClaw browser 方式（人工截图）**：
```bash
# 桌面
browser navigate <url>
browser screenshot --viewport desktop /tmp/screen-desktop.png

# 平板
browser navigate <url>
browser screenshot --viewport tablet /tmp/screen-tablet.png

# 移动
browser navigate <url>
browser screenshot --viewport mobile /tmp/screen-mobile.png
```

**视口配置（viewports.ts）：**
| 名称 | 宽度 | 高度 |
|------|------|------|
| desktop | 1920 | 1080 |
| tablet | 768 | 1024 |
| mobile | 375 | 667 |

**暗色模式**：支持（`colorScheme: 'dark'`）

### Phase 4: Accessibility Audit（访问性检查）

WCAG AA 合规性检测。

**Playwright 方式（推荐）**：
```bash
npx playwright test specs/a11y.spec.ts
```

**OpenClaw browser 方式（人工）**：
```bash
# 注入 axe-core
browser evaluate "
  import('https://cdn.jsdelivr.net/npm/axe-core@4.9.0/axe.min.js')
    .then(axe => axe.default.run())
    .then(results => window.__AXE_RESULTS = results)
"

# 读取结果
browser evaluate "window.__AXE_RESULTS"
```

**必须通过项：**
- 对比度 ≥ 4.5:1（普通文本）
- 所有 img 有 alt 属性
- 表单输入有 label 关联
- 键盘可完整导航

---

## Layer 4: browser-use Agent（AI 驱动自动化）

[browser-use](https://github.com/browser-use/browser-use) 是 AI 驱动的浏览器自动化库。用自然语言描述任务，Agent 自动完成浏览器操作。

### 安装

```bash
# 方法 1: uv（推荐，Python >= 3.11）
uv init && uv add browser-use
uvx browser-use install  # 安装 Chromium

# 方法 2: pip
pip install browser-use
```

### 使用方式

**Python API（推荐）：**
```python
import asyncio
from browser_use import Agent, Browser, ChatBrowserUse

async def main():
    browser = Browser()
    agent = Agent(
        task="Go to Google and search for AI news",
        llm=ChatBrowserUse(),  # 需要 BROWSER_USE_API_KEY
        browser=browser,
    )
    result = await agent.run()
    print(result)
    await browser.close()

asyncio.run(main())
```

**命令行工具（已安装）：**
```bash
# 使用 browser-use Agent 执行任务
uvx browser-use "帮我填这个表格: https://example.com/form"

# 安装浏览器
uvx browser-use install
```

### 快速开始

```bash
# 1. 安装
pip install browser-use

# 2. 设置 API key（可选，用云端）
export BROWSER_USE_API_KEY=your-key

# 3. 运行任务
python3 scripts/browser-use-agent.py "Go to GitHub and find the star count of browser-use"
```

### 使用场景

| 场景 | 方法 |
|------|------|
| 复杂表单填写（多页面） | browser-use Agent |
| 数据采集（无固定结构） | browser-use Agent |
| 端到端用户流程 | browser-use Agent |
| 精确断言的测试 | Playwright（Layer 2）|
| 快速截图/探索 | OpenClaw browser（Layer 1）|

### scripts/browser-use-agent.py

已集成在 web-tt 的 `scripts/` 目录中：

```bash
python3 scripts/browser-use-agent.py "Go to Google and search for AI"
```

查看脚本内容：
```bash
cat scripts/browser-use-agent.py
```

---

## Page Object 规范

### 原则
- 一个页面/流程 = 一个 Page 类
- 选择器集中管理，不散落在测试用例
- 方法返回 this 支持链式调用
- 对外暴露业务动作，不暴露实现细节

### 模板

```typescript
// pages/PageName.ts
export class PageName {
  // 选择器
  private selectors = {
    heading: 'h1',
    submitBtn: '[data-testid="submit"]',
    errorMsg: '.error',
  };

  constructor(private browser: BrowserTool) {}

  async goto() {
    await this.browser.navigate('/path');
  }

  async submit(data: Record<string, string>) {
    for (const [key, value] of Object.entries(data)) {
      await this.browser.act(`fill ${key} ${value}`);
    }
    await this.browser.act("click submit button");
  }

  async expectError(text: string) {
    await this.browser.wait(`text ${text}`);
  }
}
```

---

## 测试报告格式

```markdown
## Test Report — [URL] — [timestamp]

### Phase 1: Smoke
- Console Errors: 0 critical, 2 warnings
- Web Vitals: LCP 1.2s ✓ | CLS 0.02 ✓ | INP 89ms ✓
- Network: all 200/304 ✓

### Phase 2: Interactions
- [✓] Login flow: success
- [✓] Form validation: errors shown
- [✗] Search: no results for "abc"

### Phase 3: Visual
- Desktop (1920×1080): ✓
- Tablet (768×1024): ✗ overflow on footer
- Mobile (375×667): ✓

### Phase 4: Accessibility
- 2 violations: low contrast, missing label
- Verdict: SHIP WITH FIXES
```

---

## 工具函数

### utils/vitals.ts — Web Vitals 采集

```typescript
export async function collectVitals(page: Page) {
  return page.evaluate(() => {
    return new Promise((resolve) => {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1] as any;
        resolve({
          LCP: last.startTime,
          CLS: (window as any).LCP || 0,
          INP: (window as any).INP || 0,
        });
      }).observe({ entryTypes: ['paint', 'largest-contentful-paint'] });
    });
  });
}
```

### utils/axe-runner.ts — Accessibility 检查

```typescript
export async function runAxe(url: string) {
  // 使用 browser evaluate 注入 axe-core
}
```

---

## CI 集成

### GitHub Actions

```yaml
- name: Web TT Tests
  run: |
    npx playwright test specs/
    npx vitals-check --url ${{ env.BASE_URL }}
  env:
    BASE_URL: ${{ secrets.STAGING_URL }}
```

---

## 常见问题

**Q: 选择器不稳定怎么办？**
A: 优先用 `data-testid`，其次 `role`/`label`，避免 CSS path。参考 agent-browser 的 ref 定位。

**Q: 如何测试需要登录的页面？**
A: 使用 state save/load 保存登录后的 cookie，或在 beforeEach 中执行登录流程。

**Q: 视觉回归用什么工具？**
A: 轻量方案：`screencapture` 截图 + 人工对比。重量方案：Playwright + pixelmatch。

**Q: 无头模式能看到 UI 吗？**
A: `browser screenshot` 可在任何模式截图。调试时用 `browser screenshot --full` 获取全页。

### Layer 2b: browser-use（element index模式）

当Playwright selector不稳定或需要快速探索时，使用browser-use的state/click N交互：

```bash
browser-use open <url>          # 启动浏览器
browser-use state                # 获取元素索引
browser-use click <index>       # 按索引点击
browser-use input <index> "text"  # 输入
```

优势：无需维护selector，50ms级延迟，daemon持久化。
### Chrome Profile 复用（保留登录态）

```bash
browser-use --profile "Default" open <url>  # 复用真实Chrome已登录状态
```

### Playwright CLI screenshot（命令行截图）

直接用 Playwright CLI 截图，无需写测试：

```bash
npx playwright screenshot <url> <output.png>
npx playwright screenshot --full-page <url> output.png
npx playwright screenshot --viewport 1920,1080 <url> desktop.png
```

优势：无需启动测试runner，一行命令完成截图，可混入shell脚本。

### Playwright CLI pdf（保存为PDF）

```bash
npx playwright pdf <url> <output.pdf>
npx playwright pdf --viewport 1920,1080 <url> report.pdf
```

适用场景：报告类页面存档、打印友好输出。

### Playwright CLI codegen（录制生成代码）

```bash
npx playwright codegen <url>
# 打开浏览器，录制操作，自动生成Playwright测试代码
npx playwright codegen --target=python <url>  # 生成Python版本
```

优势：零成本生成Page Object骨架代码，快速启动新页面测试。结合 `pages/` 目录规范后可直接粘贴为 Page Object 源文件。

### Playwright CLI show-trace（trace 可视化）

```bash
npx playwright show-trace <trace.zip>
# 打开 trace viewer UI，回放每一步操作、网络请求、console日志
```

结合 Playwright 测试的 `trace: { snapshots: true }` 配置，在测试失败时自动生成 `.zip` 文件供调试分析。
