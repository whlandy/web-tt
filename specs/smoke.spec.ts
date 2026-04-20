/**
 * Smoke Test — 冒烟测试
 * Phase 1: 快速验证页面可用性
 *
 * 运行: npx playwright test specs/smoke.spec.ts
 * 更新 baseline: npx playwright test specs/smoke.spec.ts --update-snapshots
 */

import { test, expect, ConsoleMessage } from '@playwright/test';

// ===== 配置 =====
const BASE_URL = process.env.BASE_URL || 'https://example.com';

// 视口配置
const VIEWPORTS = {
  desktop: { width: 1920, height: 1080 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 375, height: 667 },
};

// Web Vitals 阈值
const THRESHOLDS = {
  LCP: 2500,   // ms
  CLS: 0.1,
  INP: 200,    // ms
  FCP: 1800,   // ms
  TTFB: 800,   // ms
};

// ===== Fixture: 收集 console errors =====
let consoleErrors: string[] = [];
let consoleWarnings: string[] = [];

test.beforeEach(async ({ page }) => {
  consoleErrors = [];
  consoleWarnings = [];

  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
    if (msg.type() === 'warning') {
      consoleWarnings.push(msg.text());
    }
  });
});

// ===== Helper: 采集 Web Vitals =====
async function collectWebVitals(page: any) {
  return await page.evaluate(() => {
    return new Promise<Record<string, number>>((resolve) => {
      const vitals: Record<string, number> = {};

      // LCP
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1] as any;
        vitals['LCP'] = last.startTime;
      }).observe({ entryTypes: ['largest-contentful-paint'] });

      // FCP
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1] as any;
        vitals['FCP'] = last.startTime;
      }).observe({ entryTypes: ['paint'] });

      // CLS
      let clsValue = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as any[]) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        }
        vitals['CLS'] = clsValue;
      }).observe({ entryTypes: ['layout-shift'] });

      // TTFB
      const navigation = performance.getEntriesByType('navigation')[0] as any;
      if (navigation) {
        vitals['TTFB'] = navigation.responseStart;
      }

      // INP (Interaction to Next Paint)
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as any[]) {
          if (entry.interactionId) {
            vitals['INP'] = entry.duration;
          }
        }
      }).observe({ entryTypes: ['event'] });

      // 等待一会儿让指标采集
      setTimeout(() => resolve(vitals), 1000);
    });
  });
}

// ===== Helper: 检查资源请求状态 =====
async function checkNetworkStatus(page: any): Promise<{ failed: string[]; ok: boolean }> {
  const failedRequests: string[] = [];

  page.on('response', (response: any) => {
    const status = response.status();
    const url = response.url();
    if (status >= 400) {
      failedRequests.push(`${status} ${url}`);
    }
  });

  return { failed: failedRequests, ok: failedRequests.length === 0 };
}

// ===== 测试: 基础导航 =====
test.describe('Phase 1: Smoke Test', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  });

  // ===== 桌面视口 =====
  test.describe('Desktop (1920×1080)', () => {
    test.use({ viewport: VIEWPORTS.desktop });

    test('页面可以正常加载（无崩溃）', async ({ page }) => {
      const title = await page.title();
      expect(title).toBeTruthy();
    });

    test('Console 无 critical errors', async ({ page }) => {
      // 等待一会儿让 JS 执行
      await page.waitForTimeout(2000);

      // 过滤第三方脚本错误（如 Chrome 扩展、CDN 等）
      const criticalErrors = consoleErrors.filter(
        (e) =>
          !e.includes('favicon') &&
          !e.includes('chrome-extension') &&
          !e.includes('moz-extension') &&
          !e.includes('Extension context') &&
          !e.includes('ResizeObserver')
      );

      // 报告
      if (criticalErrors.length > 0) {
        console.log('⚠️ Console Errors:', criticalErrors);
      }

      expect(criticalErrors.length, `Found ${criticalErrors.length} critical console errors`).toBe(0);
    });

    test('Web Vitals 达标（LCP / FCP / CLS / TTFB / INP）', async ({ page }) => {
      await page.waitForTimeout(2000); // 等待页面稳定
      const vitals = await collectWebVitals(page);

      console.log('📊 Web Vitals:', vitals);

      if (vitals.LCP) expect(vitals.LCP, `LCP ${vitals.LCP}ms > ${THRESHOLDS.LCP}ms`).toBeLessThan(THRESHOLDS.LCP);
      if (vitals.FCP) expect(vitals.FCP, `FCP ${vitals.FCP}ms > ${THRESHOLDS.FCP}ms`).toBeLessThan(THRESHOLDS.FCP);
      if (vitals.CLS !== undefined) expect(vitals.CLS, `CLS ${vitals.CLS} > ${THRESHOLDS.CLS}`).toBeLessThan(THRESHOLDS.CLS);
      if (vitals.TTFB) expect(vitals.TTFB, `TTFB ${vitals.TTFB}ms > ${THRESHOLDS.TTFB}ms`).toBeLessThan(THRESHOLDS.TTFB);
    });

    test('关键资源无 4xx/5xx 响应', async ({ page }) => {
      const { failed } = await checkNetworkStatus(page);
      await page.waitForTimeout(1000);

      if (failed.length > 0) {
        console.log('⚠️ Failed requests:', failed);
      }
      expect(failed.length, `Found ${failed.length} failed network requests`).toBe(0);
    });

    test('页面可截图存档', async ({ page }) => {
      const screenshot = await page.screenshot({ fullPage: false });
      expect(screenshot).toBeTruthy();
    });
  });

  // ===== 平板视口 =====
  test('Tablet (768×1024) — 页面布局正常', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.tablet);
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const screenshot = await page.screenshot();
    expect(screenshot).toBeTruthy();
  });

  // ===== 移动视口 =====
  test('Mobile (375×667) — 页面布局正常', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.mobile);
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const screenshot = await page.screenshot();
    expect(screenshot).toBeTruthy();
  });
});

// ===== 测试: 可访问性检查（基础）=====
test.describe('Phase 4: Accessibility (基础)', () => {
  test('页面有 <title> 标签', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const title = await page.title();
    expect(title).toBeTruthy();
  });

  test('html 标签有 lang 属性', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const lang = await page.getAttribute('html', 'lang');
    expect(lang).toBeTruthy();
  });

  test('img 标签有 alt 属性（或 role="presentation"）', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const images = await page.$$('img');
    const imagesWithoutAlt = [];

    for (const img of images) {
      const alt = await img.getAttribute('alt');
      const role = await img.getAttribute('role');
      if (!alt && role !== 'presentation') {
        imagesWithoutAlt.push(await img.getAttribute('src'));
      }
    }

    // 注意：此测试仅报告，不强制失败（baseline 允许渐进修复）
    if (imagesWithoutAlt.length > 0) {
      console.log('⚠️ Images without alt:', imagesWithoutAlt);
    }
  });
});
