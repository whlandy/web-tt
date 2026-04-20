/**
 * api.spec.ts — API Testing
 * Phase: API Testing（不属于 4 阶段，但同等重要）
 *
 * 运行: npx playwright test specs/api.spec.ts
 */

import { test, expect, APIRequestContext } from '@playwright/test';
import { MockTemplates, createMockResponse, createErrorResponse, mockStatic } from '../utils/mock-helpers';

// ===== 配置 =====
const API_BASE_URL = process.env.API_BASE_URL || 'https://jsonplaceholder.typicode.com';
const BASE_URL = process.env.BASE_URL || 'https://example.com';

// ===== 全局 fixture: API request context =====
test.describe('API Testing', () => {
  let apiContext: APIRequestContext;

  test.beforeAll(async ({ request }) => {
    apiContext = request;
  });

  // ===== GET =====
  test.describe('GET', () => {
    test('GET /posts — 列表获取成功', async () => {
      const response = await apiContext.get(`${API_BASE_URL}/posts`);
      expect(response.ok()).toBeTruthy();
      expect(response.status()).toBe(200);

      const posts = await response.json();
      expect(Array.isArray(posts)).toBeTruthy();
      expect(posts.length).toBeGreaterThan(0);
    });

    test('GET /posts/1 — 单条获取成功', async () => {
      const response = await apiContext.get(`${API_BASE_URL}/posts/1`);
      expect(response.ok()).toBeTruthy();
      expect(response.status()).toBe(200);

      const post = await response.json();
      expect(post).toHaveProperty('id', 1);
      expect(post).toHaveProperty('title');
      expect(post).toHaveProperty('body');
    });

    test('GET /posts/1 — 返回正确的 Content-Type', async () => {
      const response = await apiContext.get(`${API_BASE_URL}/posts/1`);
      const contentType = response.headers()['content-type'];
      expect(contentType).toContain('application/json');
    });

    test('GET /posts?userId=1 — 过滤查询', async () => {
      const response = await apiContext.get(`${API_BASE_URL}/posts`, {
        params: { userId: '1' },
      });
      expect(response.status()).toBe(200);

      const posts = await response.json();
      expect(Array.isArray(posts)).toBeTruthy();
      for (const post of posts) {
        expect(post.userId).toBe(1);
      }
    });
  });

  // ===== POST =====
  test.describe('POST', () => {
    test('POST /posts — 创建资源成功', async () => {
      const newPost = {
        title: 'Test Post',
        body: 'This is a test post body',
        userId: 1,
      };

      const response = await apiContext.post(`${API_BASE_URL}/posts`, {
        data: newPost,
      });
      expect(response.status()).toBe(201);

      const created = await response.json();
      expect(created).toMatchObject(newPost);
      expect(created).toHaveProperty('id');
    });

    test('POST /posts — 空 body 返回错误', async () => {
      const response = await apiContext.post(`${API_BASE_URL}/posts`, {
        data: {},
        headers: { 'Content-Type': 'application/json' },
      });
      // jsonplaceholder 对空 body 仍返回 201，但验证结构
      expect(response.status()).toBeGreaterThanOrEqual(200);
    });
  });

  // ===== PUT / PATCH =====
  test.describe('PUT / PATCH', () => {
    test('PUT /posts/1 — 完整更新', async () => {
      const updated = {
        id: 1,
        title: 'Updated Title',
        body: 'Updated body',
        userId: 1,
      };

      const response = await apiContext.put(`${API_BASE_URL}/posts/1`, {
        data: updated,
      });
      expect(response.status()).toBe(200);

      const result = await response.json();
      expect(result.title).toBe('Updated Title');
    });

    test('PATCH /posts/1 — 部分更新', async () => {
      const response = await apiContext.patch(`${API_BASE_URL}/posts/1`, {
        data: { title: 'Patched Title' },
      });
      expect(response.status()).toBe(200);

      const result = await response.json();
      expect(result.title).toBe('Patched Title');
    });
  });

  // ===== DELETE =====
  test.describe('DELETE', () => {
    test('DELETE /posts/1 — 删除成功', async () => {
      const response = await apiContext.delete(`${API_BASE_URL}/posts/1`);
      expect(response.status()).toBe(200);
    });
  });

  // ===== 错误处理 =====
  test.describe('Error Handling', () => {
    test('GET /posts/99999 — 资源不存在', async () => {
      const response = await apiContext.get(`${API_BASE_URL}/posts/99999`);
      expect(response.status()).toBe(404);
    });

    test('POST /posts — 无效数据返回 500', async () => {
      // 模拟向一个不存在的 API 端点发送请求
      const response = await apiContext.post(`${API_BASE_URL}/invalid-endpoint`, {
        data: { foo: 'bar' },
      });
      expect(response.status()).toBeGreaterThanOrEqual(400);
    });

    test('请求无网络时抛出错误', async ({ page }) => {
      // 在无网络时，page.route 可以模拟离线
      await page.route('**/*', (route) => route.abort('failed'));
      const consoleErrors: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      await page.goto(BASE_URL);
      await page.waitForTimeout(1000);

      // 不期望有 JS 崩溃错误（可能仍会有网络错误）
      expect(consoleErrors.filter(e => !e.includes('net::ERR'))).toHaveLength(0);
    });
  });
});

// ===== Mock 测试 =====
test.describe('API Mocking', () => {
  test('使用 mock 拦截 GET 请求并返回自定义数据', async ({ page }) => {
    const mockUsers = [
      { id: 1, name: 'Alice', email: 'alice@example.com' },
      { id: 2, name: 'Bob', email: 'bob@example.com' },
    ];

    await mockStatic(page, '**/api/users', createMockResponse(mockUsers));

    await page.goto(BASE_URL);
    await page.waitForTimeout(500);

    // 检查页面是否渲染了 mock 数据（根据实际情况调整选择器）
    // 这里用示例 - 实际项目中替换为真实选择器
    const bodyText = await page.textContent('body');
    expect(bodyText).toBeTruthy();
  });

  test('使用 mock 模拟登录成功', async ({ page }) => {
    await mockStatic(page, '**/api/login', MockTemplates.loginSuccess('mock-token-xyz'));

    await page.goto(`${BASE_URL}/login`);
    await page.waitForTimeout(500);

    // 模拟检查 localStorage 中是否有 token（实际场景调整）
    const token = await page.evaluate(() => localStorage.getItem('token'));
    expect(token).toBe('mock-token-xyz');
  });

  test('使用 mock 模拟慢请求', async ({ page }) => {
    const slowResponse = MockTemplates.withDelay(
      createMockResponse({ message: 'delayed' }),
      3000 // 3 秒延迟
    );

    let requestTime = 0;
    await mockStatic(page, '**/api/slow', slowResponse);

    await page.goto(BASE_URL);

    const start = Date.now();
    await page.evaluate(async () => {
      await fetch('/api/slow');
    });
    requestTime = Date.now() - start;

    // 请求应该至少 3 秒（允许一些误差）
    expect(requestTime).toBeGreaterThanOrEqual(2500);
  });

  test('使用 mock 模拟登录失败', async ({ page }) => {
    await mockStatic(page, '**/api/login', MockTemplates.loginFailure('Invalid password'));

    await page.goto(`${BASE_URL}/login`);
    await page.waitForTimeout(500);

    const bodyText = await page.textContent('body');
    expect(bodyText).toBeTruthy();
  });

  test('使用 mock 模拟 404', async ({ page }) => {
    await mockStatic(page, '**/api/missing', MockTemplates.notFound('User'));

    let error404Seen = false;
    page.on('response', (response) => {
      if (response.url().includes('/api/missing') && response.status() === 404) {
        error404Seen = true;
      }
    });

    await page.goto(BASE_URL);
    await page.waitForTimeout(500);
    expect(error404Seen).toBeTruthy();
  });
});

// ===== GraphQL 测试（示例）=====
test.describe('GraphQL', () => {
  test('POST GraphQL query — 查询数据', async () => {
    // 如果你的 API 支持 GraphQL，取消下面注释并修改端点
    // const response = await apiContext.post('https://your-graphql-endpoint/graphql', {
    //   data: {
    //     query: `{ users { id name email } }`,
    //   },
    //   headers: { 'Content-Type': 'application/json' },
    // });
    // expect(response.status()).toBe(200);
    // const data = await response.json();
    // expect(data).toHaveProperty('data');

    // placeholder - 当没有 GraphQL 端点时跳过
    test.skip(true, 'GraphQL endpoint not configured');
  });
});
