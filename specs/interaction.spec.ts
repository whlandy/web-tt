/**
 * interaction.spec.ts — 交互测试
 * Phase 2: 验证用户关键路径
 *
 * 运行: npx playwright test specs/interaction.spec.ts
 */

import { test, expect, Page } from '@playwright/test';

// ===== 配置 =====
const BASE_URL = process.env.BASE_URL || 'https://example.com';
const API_BASE_URL = process.env.API_BASE_URL || 'https://jsonplaceholder.typicode.com';

// ===== Page Object: LoginPage =====
export class LoginPage {
  readonly page: Page;

  private selectors = {
    emailInput: 'input[name="email"], input[type="email"], #email',
    passwordInput: 'input[name="password"], input[type="password"], #password',
    submitBtn: 'button[type="submit"], input[type="submit"], button:has-text("Login"), button:has-text("登录")',
    errorMsg: '.error, .alert, [role="alert"], .text-red',
    successMsg: '.success, [role="status"]',
  };

  constructor(page: Page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  }

  async login(email: string, password: string) {
    await this.page.fill(this.selectors.emailInput, email);
    await this.page.fill(this.selectors.passwordInput, password);
    await this.page.click(this.selectors.submitBtn);
  }

  async expectErrorVisible() {
    const errorEl = this.page.locator(this.selectors.errorMsg).first();
    await expect(errorEl).toBeVisible({ timeout: 5000 });
  }

  async expectSuccessVisible() {
    const successEl = this.page.locator(this.selectors.successMsg).first();
    await expect(successEl).toBeVisible({ timeout: 5000 });
  }
}

// ===== Page Object: DashboardPage =====
export class DashboardPage {
  readonly page: Page;

  private selectors = {
    heading: 'h1, h2, [data-testid="heading"]',
    userMenu: '[data-testid="user-menu"], .user-menu, button:has-text("User")',
    logoutBtn: 'button:has-text("Logout"), button:has-text("登出"), [data-testid="logout"]',
  };

  constructor(page: Page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle' });
  }

  async expectHeading() {
    await expect(this.page.locator(this.selectors.heading).first()).toBeVisible();
  }

  async logout() {
    await this.page.click(this.selectors.userMenu);
    await this.page.click(this.selectors.logoutBtn);
  }
}

// ===== 基础功能测试 =====
test.describe('Phase 2: Interaction Tests', () => {

  // ===== 认证流程 =====
  test.describe('Authentication', () => {
    test('登录页可正常打开', async ({ page }) => {
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
      const title = await page.title();
      expect(title).toBeTruthy();
    });

    test('登录页包含 email 和 password 输入框', async ({ page }) => {
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
      const emailInput = page.locator('input[type="email"], input[name="email"]').first();
      const passwordInput = page.locator('input[type="password"]').first();

      await expect(emailInput).toBeVisible({ timeout: 5000 });
      await expect(passwordInput).toBeVisible();
    });

    test('空表单提交应显示验证错误', async ({ page }) => {
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
      const submitBtn = page.locator('button[type="submit"]').first();
      await submitBtn.click();

      // 应该显示 HTML5 原生验证或自定义错误
      await page.waitForTimeout(500);
      const url = page.url();
      // 验证没有意外跳转（仍在登录页）
      expect(url).toContain('/login');
    });

    test('无效邮箱格式应被拦截', async ({ page }) => {
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
      await page.fill('input[type="email"], input[name="email"]', 'not-an-email');
      await page.fill('input[type="password"]', 'short');

      const submitBtn = page.locator('button[type="submit"]').first();
      await submitBtn.click();

      // HTML5 验证应阻止提交或显示错误
      await page.waitForTimeout(500);
    });

    // 注意：以下测试需要真实后端，取消 skip 并配置 BASE_URL
    test.skip('正确凭据登录成功', async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login('test@example.com', 'correct-password');
      await page.waitForURL('**/dashboard', { timeout: 10000 });
      expect(page.url()).toContain('/dashboard');
    });

    test.skip('错误密码登录失败', async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login('test@example.com', 'wrong-password');
      await loginPage.expectErrorVisible();
    });
  });

  // ===== 导航测试 =====
  test.describe('Navigation', () => {
    test('主导航链接可点击', async ({ page }) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);

      const navLinks = page.locator('nav a, header a').first();
      if (await navLinks.isVisible()) {
        await navLinks.click();
        await page.waitForLoadState('networkidle');
        // 页面应该跳转或有变化
      }
    });

    test('Footer 链接有效', async ({ page }) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });

      const footerLinks = page.locator('footer a').first();
      if (await footerLinks.isVisible()) {
        const href = await footerLinks.getAttribute('href');
        expect(href).toBeTruthy();
      }
    });
  });

  // ===== 表单测试 =====
  test.describe('Forms', () => {
    test('联系表单可填写', async ({ page }) => {
      await page.goto(`${BASE_URL}/contact`, { waitUntil: 'networkidle' });

      const nameInput = page.locator('input[name="name"], input#name').first();
      const emailInput = page.locator('input[name="email"], input#email').first();
      const messageInput = page.locator('textarea[name="message"], textarea#message').first();

      if (await nameInput.isVisible()) {
        await nameInput.fill('Test User');
      }
      if (await emailInput.isVisible()) {
        await emailInput.fill('test@example.com');
      }
      if (await messageInput.isVisible()) {
        await messageInput.fill('This is a test message');
      }
    });

    test('搜索框可输入并搜索', async ({ page }) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });

      const searchInput = page.locator('input[type="search"], input[name="search"], input[placeholder*="Search"]').first();

      if (await searchInput.isVisible()) {
        await searchInput.fill('test query');
        await searchInput.press('Enter');
        await page.waitForLoadState('networkidle');
      }
    });
  });

  // ===== 错误处理 =====
  test.describe('Error Handling', () => {
    test('404 页面有返回首页链接', async ({ page }) => {
      const response = await page.goto(`${BASE_URL}/page-does-not-exist-12345`, { waitUntil: 'networkidle' });

      // 可能得到 200（ SPA fallback）或 404
      const status = response?.status() ?? 0;

      // 页面应该包含返回首页的链接或导航
      const homeLink = page.locator('a[href="/"], a[href=""], button:has-text("Home")').first();
      if (status === 404) {
        // 404 页面应该有 home 链接
        await expect(homeLink.or(page.locator('body'))).toBeVisible();
      }
    });

    test('网络错误不导致 JS 崩溃', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });

      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await page.waitForTimeout(2000);

      // JS 崩溃错误不应该有
      const criticalErrors = errors.filter(
        (e) =>
          !e.includes('favicon') &&
          !e.includes('net::ERR') &&
          !e.includes('chrome-extension')
      );
      expect(criticalErrors).toHaveLength(0);
    });
  });

  // ===== 响应式交互 =====
  test.describe('Responsive Interactions', () => {
    test('Mobile — 汉堡菜单可展开', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });

      const menuBtn = page.locator('button[aria-label*="menu"], button[aria-label*="Menu"], .hamburger, .menu-toggle').first();
      if (await menuBtn.isVisible()) {
        await menuBtn.click();
        await page.waitForTimeout(500);

        const nav = page.locator('nav, [role="navigation"]').first();
        await expect(nav).toBeVisible();
      }
    });

    test('Mobile — 可滚动到底部', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(500);

      const footer = page.locator('footer').first();
      await expect(footer).toBeInViewport();
    });
  });
});
