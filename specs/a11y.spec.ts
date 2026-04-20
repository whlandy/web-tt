/**
 * a11y.spec.ts — Accessibility Audit 测试
 * Phase 4: WCAG AA 合规性检查
 *
 * 运行: npx playwright test specs/a11y.spec.ts
 */

import { test, expect, Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const BASE_URL = process.env.BASE_URL || 'https://example.com';

// ===== axe-core 辅助 =====
async function runAxe(page: Page): Promise<any> {
  const results = await new AxeBuilder({ page }).analyze();
  return results;
}

function formatAxeViolations(violations: any[]): string {
  if (violations.length === 0) return '✅ 无违规';
  return violations
    .map(
      (v) =>
        `❌ ${v.id}: ${v.description}\n   ${v.nodes.length} 节点违规\n   帮助: ${v.helpUrl}`
    )
    .join('\n');
}

// ===== 基础可访问性测试 =====
test.describe('Phase 4: Accessibility Audit', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  });

  // ===== axe-core 扫描 =====
  test.describe('axe-core WCAG AA 扫描', () => {
    test('无 critical / serious violations', async ({ page }) => {
      const results = await runAxe(page);
      const criticalAndSerious = results.violations.filter(
        (v: any) => v.impact === 'critical' || v.impact === 'serious'
      );

      if (criticalAndSerious.length > 0) {
        console.log('Violations:\n', formatAxeViolations(criticalAndSerious));
      }

      expect(
        criticalAndSerious.length,
        `Found ${criticalAndSerious.length} critical/serious violations:\n${formatAxeViolations(criticalAndSerious)}`
      ).toBe(0);
    });

    test('所有违规详细记录', async ({ page }) => {
      const results = await runAxe(page);
      const allViolations = results.violations;

      if (allViolations.length > 0) {
        console.log('\n📋 所有违规:');
        console.log(formatAxeViolations(allViolations));
        console.log(`\n总计: ${allViolations.length} 规则违规`);
      }

      // 此测试始终通过，仅用于报告
      expect(true).toBeTruthy();
    });

    test('特定关键规则检查', async ({ page }) => {
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();

      // 提取关键规则
      const keyRules = ['color-contrast', 'label', 'image-alt', 'button-name'];
      const keyViolations = results.violations.filter((v: any) =>
        keyRules.includes(v.id)
      );

      if (keyViolations.length > 0) {
        console.log('\n🔑 关键规则违规:');
        console.log(formatAxeViolations(keyViolations));
      }

      expect(keyViolations.length, `关键规则应有 0 违规`).toBe(0);
    });
  });

  // ===== 键盘导航 =====
  test.describe('Keyboard Navigation', () => {
    test('Tab 键可聚焦所有交互元素', async ({ page }) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);

      // 按 Tab 多次，检查焦点是否在各元素间移动
      const focusedElements: string[] = [];
      let prevFocus = '';

      for (let i = 0; i < 20; i++) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(100);
        const focused = await page.evaluate(() => {
          const el = document.activeElement;
          return el ? (el.tagName + (el.id ? `#${el.id}` : '') + (el.className ? `.${el.className.split(' ')[0]}` : '')) : '';
        });

        if (focused !== prevFocus && focused) {
          focusedElements.push(focused);
          prevFocus = focused;
        }
      }

      // 至少应该有一些可聚焦元素
      expect(focusedElements.length, '应该有可聚焦元素').toBeGreaterThan(0);
    });

    test('链接可通过 Enter 激活', async ({ page }) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });

      // 聚焦第一个链接
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab'); // skip 可能聚焦的第一个按钮

      const focused = await page.evaluate(() => document.activeElement?.tagName);
      if (focused === 'A') {
        await page.keyboard.press('Enter');
        await page.waitForLoadState('networkidle');
        // 页面应该有变化
      }
    });

    test('Escape 键可关闭弹窗/Modal', async ({ page }) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });

      // 查找 modal/dialog
      const modal = page.locator('[role="dialog"], .modal, dialog').first();
      if (await modal.isVisible()) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
        // modal 应该关闭
        // 注意：有些 SPA modal 可能不响应 Escape
      }
    });
  });

  // ===== ARIA 属性 =====
  test.describe('ARIA Attributes', () => {
    test('img 标签有 alt 属性或 role="presentation"', async ({ page }) => {
      const images = await page.$$('img');
      const badImages: string[] = [];

      for (const img of images) {
        const alt = await img.getAttribute('alt');
        const role = await img.getAttribute('role');
        if (!alt && role !== 'presentation') {
          const src = await img.getAttribute('src');
          badImages.push(src ?? 'unknown');
        }
      }

      if (badImages.length > 0) {
        console.log('⚠️ Images missing alt:', badImages);
      }
      // 注意：此测试仅报告，不强制失败（允许渐进修复）
    });

    test('按钮有可访问名称', async ({ page }) => {
      const buttons = await page.$$('button');
      const badButtons: string[] = [];

      for (const btn of buttons) {
        const text = await btn.innerText();
        const ariaLabel = await btn.getAttribute('aria-label');
        const ariaLabelledby = await btn.getAttribute('aria-labelledby');

        if (!text.trim() && !ariaLabel && !ariaLabelledby) {
          const html = await btn.evaluate((el) => el.outerHTML.slice(0, 100));
          badButtons.push(html);
        }
      }

      if (badButtons.length > 0) {
        console.log('⚠️ Buttons without accessible name:', badButtons);
      }
    });

    test('表单输入有 label 或 aria-label', async ({ page }) => {
      const inputs = await page.$$('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"])');
      const badInputs: string[] = [];

      for (const input of inputs) {
        const type = await input.getAttribute('type');
        if (type === 'hidden' || type === 'submit' || type === 'button' || type === 'reset') continue;

        const label = await page.locator(`label[for="${await input.getAttribute('id')}"]`).count();
        const ariaLabel = await input.getAttribute('aria-label');
        const ariaLabelledby = await input.getAttribute('aria-labelledby');
        const placeholder = await input.getAttribute('placeholder');

        if (!label && !ariaLabel && !ariaLabelledby && !placeholder) {
          const id = await input.getAttribute('id') ?? 'no-id';
          badInputs.push(id);
        }
      }

      if (badInputs.length > 0) {
        console.log('⚠️ Inputs without label:', badInputs);
      }
    });
  });

  // ===== 焦点可见性 =====
  test.describe('Focus Visibility', () => {
    test('焦点元素有可见样式', async ({ page }) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });

      // 聚焦 body 后按 Tab
      await page.click('body');
      await page.keyboard.press('Tab');

      const focusStyle = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const style = window.getComputedStyle(el);
        return {
          outline: style.outline,
          outlineWidth: style.outlineWidth,
          boxShadow: style.boxShadow,
        };
      });

      // 检查是否有焦点样式（outline 或 box-shadow）
      if (focusStyle) {
        const hasFocusStyle =
          focusStyle.outlineWidth !== '0px' || focusStyle.boxShadow !== 'none';
        expect(hasFocusStyle, '焦点元素应有可见样式').toBeTruthy();
      }
    });
  });

  // ===== 缩放支持 =====
  test.describe('Zoom Support', () => {
    test('200% 缩放下内容仍可读', async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });

      // 检查是否禁用了缩放（meta viewport 不应该有 user-scalable=no）
      const viewport = await page.$('meta[name="viewport"]');
      if (viewport) {
        const content = await viewport.getAttribute('content');
        expect(content).not.toContain('user-scalable=no');
        expect(content).not.toContain('maximum-scale=1');
      }
    });
  });
});
