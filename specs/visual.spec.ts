/**
 * visual.spec.ts — Visual Regression 测试
 * Phase 3: 视觉回归测试
 *
 * 运行: npx playwright test specs/visual.spec.ts
 * 更新 baseline: npx playwright test specs/visual.spec.ts --update-snapshots
 */

import { test, expect } from '@playwright/test';
import { VIEWPORTS, VIEWPORT_GROUPS, snapshotName, getViewport } from '../utils/viewports';

// ===== 配置 =====
const BASE_URL = process.env.BASE_URL || 'https://example.com';
const SNAPSHOT_DIR = '__snapshots__';

// ===== Helper: 注册视口 =====
function registerViewports() {
  for (const [key, vp] of Object.entries(VIEWPORTS)) {
    test.use({
      name: vp.name,
      viewport: { width: vp.width, height: vp.height },
    });
  }
}

// ===== 测试: 多视口截图 =====
test.describe('Visual Regression — 视口测试', () => {

  // ===== 桌面视口 =====
  test.describe('Desktop', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      // 等待页面动画完成
      await page.waitForTimeout(500);
    });

    test('Desktop 1920×1080 — 全页截图', async ({ page }) => {
      await expect(page).toHaveScreenshot(
        `${snapshotName(new URL(BASE_URL).pathname, 'desktop')}--fullpage.png`,
        { fullPage: true }
      );
    });

    test('Desktop 1920×1080 — 首屏截图', async ({ page }) => {
      await expect(page).toHaveScreenshot(
        `${snapshotName(new URL(BASE_URL).pathname, 'desktop')}--viewport.png`
      );
    });

    test('Desktop 1280×720 — 全页截图', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.waitForTimeout(300);
      await expect(page).toHaveScreenshot(
        `${snapshotName(new URL(BASE_URL).pathname, 'desktop-hd')}--fullpage.png`,
        { fullPage: true }
      );
    });
  });

  // ===== 平板视口 =====
  test.describe('Tablet', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
    });

    test('Tablet 768×1024 (竖屏) — 首屏', async ({ page }) => {
      await expect(page).toHaveScreenshot(
        `${snapshotName(new URL(BASE_URL).pathname, 'tablet')}--viewport.png`
      );
    });

    test('Tablet 1024×768 (横屏) — 首屏', async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.waitForTimeout(300);
      await expect(page).toHaveScreenshot(
        `${snapshotName(new URL(BASE_URL).pathname, 'tablet-landscape')}--viewport.png`
      );
    });
  });

  // ===== 移动视口 =====
  test.describe('Mobile', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
    });

    test('Mobile 375×667 — 首屏', async ({ page }) => {
      await expect(page).toHaveScreenshot(
        `${snapshotName(new URL(BASE_URL).pathname, 'mobile')}--viewport.png`
      );
    });

    test('Mobile 414×896 — 首屏', async ({ page }) => {
      await page.setViewportSize({ width: 414, height: 896 });
      await page.waitForTimeout(300);
      await expect(page).toHaveScreenshot(
        `${snapshotName(new URL(BASE_URL).pathname, 'mobile-large')}--viewport.png`
      );
    });
  });

  // ===== 暗色模式 =====
  test.describe('Dark Mode', () => {
    test.beforeEach(async ({ page }) => {
      // 强制暗色模式
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
    });

    test('Desktop Dark Mode — 首屏', async ({ page }) => {
      await expect(page).toHaveScreenshot(
        `${snapshotName(new URL(BASE_URL).pathname, 'desktop', 'dark')}--viewport.png`
      );
    });

    test('Mobile Dark Mode — 首屏', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.waitForTimeout(300);
      await expect(page).toHaveScreenshot(
        `${snapshotName(new URL(BASE_URL).pathname, 'mobile', 'dark')}--viewport.png`
      );
    });
  });

  // ===== 特定元素截图 =====
  test.describe('Element Screenshots', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
    });

    test('Header 区域截图', async ({ page }) => {
      // 用 CSS 选择器截取 header
      const header = page.locator('header').first();
      await expect(header).toHaveScreenshot(
        `${snapshotName(new URL(BASE_URL).pathname, 'desktop', 'light')}--header.png`,
        { timeout: 10_000 }
      );
    });

    test('主内容区截图（无 header/footer）', async ({ page }) => {
      // 用 locator 截取 main 区域
      const main = page.locator('main').first();
      await expect(main).toHaveScreenshot(
        `${snapshotName(new URL(BASE_URL).pathname, 'desktop', 'light')}--main.png`,
        { timeout: 10_000 }
      );
    });
  });
});

// ===== 测试: 布局问题检测（无需 baseline）=====
test.describe('Layout Checks (无 baseline)', () => {

  test('Desktop — 内容无水平溢出', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const windowWidth = await page.evaluate(() => window.innerWidth);
    expect(bodyWidth, `Body width ${bodyWidth} should not exceed window ${windowWidth}`).toBeLessThanOrEqual(windowWidth);
  });

  test('Mobile — 内容无水平溢出', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const windowWidth = await page.evaluate(() => window.innerWidth);
    expect(bodyWidth, `Body width ${bodyWidth} should not exceed window ${windowWidth}`).toBeLessThanOrEqual(windowWidth);
  });

  test('Tablet — 内容无水平溢出', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const windowWidth = await page.evaluate(() => window.innerWidth);
    expect(bodyWidth, `Body width ${bodyWidth} should not exceed window ${windowWidth}`).toBeLessThanOrEqual(windowWidth);
  });

  test('关键元素在视口内可见（无截断）', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    // 检查 body 是否在视口内（无 bottom裁切）
    const bodyBounds = await page.locator('body').first().boundingBox();
    const viewportHeight = 667;

    if (bodyBounds) {
      expect(bodyBounds.y + bodyBounds.height, 'Body should be within viewport').toBeLessThanOrEqual(viewportHeight);
    }
  });
});
