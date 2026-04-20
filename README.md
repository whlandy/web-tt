# web-tt — Web Testing Toolkit

网页测试综合解决方案，涵盖功能测试、视觉回归、访问性检查。

## 快速开始

### 1. 冒烟测试（Smoke Test）

```bash
browser navigate https://example.com
browser snapshot
# 检查 console errors 和 Web Vitals
```

### 2. 交互测试（Interaction Test）

```bash
browser navigate https://example.com/login
browser act "fill email test@example.com"
browser act "fill password secret"
browser act "click submit"
```

### 3. 视觉检查（Visual）

```bash
browser navigate https://example.com
browser screenshot /tmp/screenshot.png
```

### 4. 无障碍检查（Accessibility）

```bash
browser evaluate "..."
# 运行 axe-core 并读取结果
```

## 目录结构

```
web-tt/
├── SKILL.md              # 主技能说明
├── pages/                # Page Object
│   ├── LoginPage.ts      # 示例
│   └── PageName.ts       # 模板
├── specs/                # 测试用例
├── utils/                # 工具函数
│   ├── vitals.ts         # Web Vitals
│   └── axe-runner.ts     # axe-core
└── templates/            # 模板
    └── page-template.ts  # Page Object 模板
```

## 4 阶段测试法

### Phase 1: Smoke Test
- Console errors 检查
- Core Web Vitals (LCP/CLS/INP)
- 网络请求状态

### Phase 2: Interaction Test
- 表单填写 + 提交
- 认证流程
- 关键用户路径

### Phase 3: Visual Regression
- 多视口截图 (375/768/1440)
- 布局问题检测

### Phase 4: Accessibility Audit
- WCAG AA 合规
- 键盘导航
- axe-core 检查

## Page Object 模式

```typescript
// pages/MyPage.ts
export class MyPage {
  private selectors = {
    input: '[data-testid="my-input"]',
    submit: '[data-testid="submit"]',
  };

  constructor(private browser: BrowserTool) {}

  async fill(data: string) {
    await this.browser.act(`fill input ${data}`);
  }

  async submit() {
    await this.browser.act("click submit button");
  }
}
```

## 测试报告

```
## Test Report — [URL] — [timestamp]

### Phase 1: Smoke
✓ Console Errors: 0 critical
✓ Web Vitals: LCP 1.2s, CLS 0.02, INP 89ms

### Phase 2: Interactions
✓ Login flow: success
✓ Form validation: errors shown

### Phase 3: Visual
✓ Desktop (1920×1080)
✓ Tablet (768×1024)

### Phase 4: Accessibility
✓ No critical violations

Verdict: ✅ READY TO SHIP
```

## 工具函数

| 文件 | 用途 |
|------|------|
| `utils/vitals.ts` | Web Vitals 采集 |
| `utils/axe-runner.ts` | axe-core 封装 |

## 参考资料

- [Playwright](https://playwright.dev/)
- [axe-core](https://axe-core.org/)
- [Web Vitals](https://web.dev/vitals/)
- [WCAG 2.1](https://www.w3.org/WAI/WCAG21/quickref/)
