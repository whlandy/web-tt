import { defineConfig, devices } from '@playwright/test';

/**
 * web-tt Playwright 配置
 * 基于 web-tt-research-report.md 的推荐架构
 */
export default defineConfig({
  // 测试入口
  testDir: './specs',

  // 完整超时
  timeout: 30_000,

  // 期望超时（expect 断言）
  expect: {
    timeout: 5_000,
  },

  // 全局 setup/teardown
  globalSetup: undefined,
  globalTeardown: undefined,

  // 报告器
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],

  // 全局 fixture
  use: {
    // BASE_URL 环境变量，默认值
    baseURL: process.env.BASE_URL || 'https://example.com',

    // 追踪录制（CI 中开启）
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',

    // Video（失败时录制）
    video: 'retain-on-failure',

    // 是否 headless（CI 中 headless，本地可改为 true）
    headless: true,
  },

  // 项目定义（多浏览器）
  projects: [
    // ===== Chromium =====
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: {
          args: ['--start-maximized'],
        },
      },
    },

    // ===== Firefox =====
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
      },
    },

    // ===== WebKit =====
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
      },
    },

    // ===== Mobile Chrome =====
    {
      name: 'Mobile Chrome',
      use: {
        ...devices['Pixel 5'],
      },
    },

    // ===== Mobile Safari =====
    {
      name: 'Mobile Safari',
      use: {
        ...devices['iPhone 12'],
      },
    },
  ],

  // CI 环境变量
  ...(process.env.CI === 'true' && {
    reporter: [
      ['html', { outputFolder: 'playwright-report' }],
      ['github'],
    ],
    use: {
      headless: true,
      trace: 'on',
      video: 'on',
      screenshot: 'on',
    },
  }),
});
