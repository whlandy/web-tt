/**
 * mock-helpers.ts — Playwright Network Mocking 辅助函数
 *
 * 提供 route.fulfill() / route.intercept() 封装
 * 用于 API testing 中拦截、mock、延迟请求
 */

import { Page, Route, RouteHandler, APIRequestContext } from '@playwright/test';

// ===== 类型定义 =====

export type MockResponse<T = unknown> = {
  status?: number;
  headers?: Record<string, string>;
  body?: T;
  delay?: number; // ms，延迟响应
};

export type MockEndpoint = {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'ANY';
  url: string | RegExp;
  handler: RouteHandler;
};

// ===== 基础 Mock 函数 =====

/**
 * 创建一个静态 mock 响应
 */
export function createMockResponse<T>(
  body: T,
  options: { status?: number; headers?: Record<string, string>; delay?: number } = {}
) {
  const { status = 200, headers = {}, delay = 0 } = options;
  return { status, headers: { 'Content-Type': 'application/json', ...headers }, body, delay };
}

/**
 * 创建一个 mock 错误响应
 */
export function createErrorResponse(status: number, message: string, delay = 0) {
  return createMockResponse({ error: message, status }, { status, delay });
}

// ===== Route 注册 =====

/**
 * 为 Page 注册静态 mock（最常用）
 */
export function mockStatic(page: Page, url: string | RegExp, response: MockResponse) {
  return page.route(url, (route) => {
    const { status, headers, body, delay } = response;
    if (delay > 0) {
      setTimeout(() => route.fulfill({ status: status!, headers, body: JSON.stringify(body) }), delay);
    } else {
      route.fulfill({ status: status!, headers, body: JSON.stringify(body) });
    }
  });
}

/**
 * 为 Page 注册动态 mock handler（基于请求内容返回不同响应）
 */
export function mockDynamic(page: Page, url: string | RegExp, handler: (route: Route) => void) {
  return page.route(url, handler);
}

/**
 * 中止（abort）特定请求
 */
export function abortRequest(page: Page, url: string | RegExp, reason = 'Failed') {
  return page.route(url, (route) => route.abort(reason));
}

// ===== Fixture helpers =====

/**
 * 批量注册 mock endpoints
 */
export function applyMockEndpoints(page: Page, endpoints: MockEndpoint[]) {
  return Promise.all(
    endpoints.map(({ method, url, handler }) => page.route(url, handler))
  );
}

// ===== 常用 mock 模板 =====

export const MockTemplates = {
  /**
   * 模拟用户列表响应
   */
  userList: (users: Array<{ id: number; name: string; email: string }>) =>
    createMockResponse(users),

  /**
   * 模拟单个用户响应
   */
  user: (user: { id: number; name: string; email: string }) =>
    createMockResponse(user),

  /**
   * 模拟登录成功
   */
  loginSuccess: (token = 'mock-jwt-token-12345') =>
    createMockResponse({
      token,
      user: { id: 1, name: 'Test User', email: 'test@example.com' },
    }),

  /**
   * 模拟登录失败
   */
  loginFailure: (message = 'Invalid credentials') =>
    createErrorResponse(401, message),

  /**
   * 模拟 404
   */
  notFound: (resource = 'Resource') =>
    createErrorResponse(404, `${resource} not found`),

  /**
   * 模拟服务器错误
   */
  serverError: (message = 'Internal Server Error') =>
    createErrorResponse(500, message),

  /**
   * 模拟网络延迟（慢请求）
   */
  withDelay: <T>(response: MockResponse<T>, delayMs: number): MockResponse<T> => ({
    ...response,
    delay: delayMs,
  }),
};

// ===== APIRequestContext helpers =====

/**
 * 为 APIRequestContext 设置默认 headers
 */
export async function apiGet(
  request: APIRequestContext,
  url: string,
  options: {
    headers?: Record<string, string>;
    params?: Record<string, string>;
    expectedStatus?: number;
  } = {}
) {
  const { headers = {}, params = {}, expectedStatus = 200 } = options;

  const response = await request.get(url, { headers, params });
  expect(response.status()).toBe(expectedStatus);
  return response;
}

/**
 * POST 请求 helper
 */
export async function apiPost<T = unknown>(
  request: APIRequestContext,
  url: string,
  data: T,
  options: {
    headers?: Record<string, string>;
    expectedStatus?: number;
  } = {}
) {
  const { headers = {}, expectedStatus = 201 } = options;

  const response = await request.post(url, { data, headers });
  expect(response.status()).toBe(expectedStatus);
  return response;
}

/**
 * GraphQL 请求 helper
 */
export async function apiGraphQL(
  request: APIRequestContext,
  url: string,
  query: string,
  variables: Record<string, unknown> = {},
  options: { expectedStatus?: number } = {}
) {
  const { expectedStatus = 200 } = options;

  const response = await request.post(url, {
    data: { query, variables },
    headers: { 'Content-Type': 'application/json' },
  });
  expect(response.status()).toBe(expectedStatus);
  return response;
}
