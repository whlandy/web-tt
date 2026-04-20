/**
 * midscene-helper.ts — Midscene AI 驱动测试封装
 *
 * 整合 vitest-midscene-e2e 的 WebTest + aiAct 模式
 * 用于：当 Playwright selector 不稳定时，使用自然语言 aiAct 作为备选方案
 *
 * 何时用：
 * - Playwright selector 不稳定，频繁变动
 * - 复杂多步操作（aiAct 可自主规划）
 * - 快速探索性测试
 *
 * 何时不用：
 * - 需要精确、可重复的测试（用 Playwright）
 * - CI 流水线（aiAct 有 AI 延迟和费用）
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import { Page } from '@playwright/test';

const execAsync = promisify(exec);

// ===== 类型定义 =====

export type MidsceneModelConfig = {
  apiKey: string;
  baseUrl: string;
  modelName: string;
  family: string;
};

export type MidsceneOptions = {
  /** 页面实例（用于截图读取） */
  page: Page;
  /** 模型配置 */
  model: MidsceneModelConfig;
  /** 超时 ms */
  timeoutMs?: number;
  /** 调试模式 */
  debug?: boolean;
  /** Midscene 工作目录（默认 temp） */
  workDir?: string;
};

// ===== .env 加载 =====
export function loadMidsceneEnv(): MidsceneModelConfig | null {
  const apiKey = process.env.MIDSCENE_MODEL_API_KEY;
  const baseUrl = process.env.MIDSCENE_MODEL_BASE_URL;
  const modelName = process.env.MIDSCENE_MODEL_NAME;
  const family = process.env.MIDSCENE_MODEL_FAMILY;

  if (!apiKey || !baseUrl || !modelName || !family) {
    return null;
  }

  return { apiKey, baseUrl, modelName, family };
}

// ===== MidsceneHelper =====

/**
 * MidsceneHelper — Playwright Page 的 AI 驱动封装
 *
 * 注意：Midscene CLI 控制独立的 Puppeteer 浏览器（与 Playwright 分离）
 * 这不是 Playwright 的 CDP 会话，而是独立的浏览器进程
 *
 * 使用方法：
 * ```ts
 * const midscene = await MidsceneHelper.fromPage(page);
 * await midscene.connect('https://example.com');
 * await midscene.act('click the login button');
 * await midscene.disconnect();
 * ```
 */
export class MidsceneHelper {
  private page: Page;
  private model: MidsceneModelConfig;
  private timeoutMs: number;
  private debug: boolean;
  private workDir: string;
  private connected: boolean = false;

  private constructor(
    page: Page,
    model: MidsceneModelConfig,
    timeoutMs = 120_000,
    debug = false,
    workDir?: string
  ) {
    this.page = page;
    this.model = model;
    this.timeoutMs = timeoutMs;
    this.debug = debug;
    this.workDir = workDir ?? fs.mkdtempSync(path.join('/tmp', 'midscene-'));
  }

  /**
   * 从 Page 创建 MidsceneHelper（自动加载 .env 配置）
   */
  static async fromPage(
    page: Page,
    options: Partial<MidsceneOptions> = {}
  ): Promise<MidsceneHelper> {
    const model = options.model ?? loadMidsceneEnv();
    if (!model) {
      throw new Error(
        'Midscene env not configured. Set MIDSCENE_MODEL_API_KEY, MIDSCENE_MODEL_BASE_URL, MIDSCENE_MODEL_NAME, MIDSCENE_MODEL_FAMILY in .env'
      );
    }
    return new MidsceneHelper(
      page,
      model,
      options.timeoutMs,
      options.debug,
      options.workDir
    );
  }

  /**
   * 快速检查 Midscene 是否可用
   */
  static isConfigured(): boolean {
    return loadMidsceneEnv() !== null;
  }

  /**
   * 执行 Midscene CLI 命令
   */
  private async midsceneCmd(
    cmd: string,
    args: string[]
  ): Promise<{ stdout: string; stderr: string }> {
    const env = {
      ...process.env,
      MIDSCENE_MODEL_API_KEY: this.model.apiKey,
      MIDSCENE_MODEL_BASE_URL: this.model.baseUrl,
      MIDSCENE_MODEL_NAME: this.model.modelName,
      MIDSCENE_MODEL_FAMILY: this.model.family,
    };

    const fullArgs = [cmd, ...args];
    this.debug &&
      console.log(`[Midscene] npx @midscene/web@1 ${fullArgs.join(' ')}`);

    const result = await execAsync(
      `npx --yes @midscene/web@1 ${fullArgs.map((a) => `"${a}"`).join(' ')}`,
      {
        env,
        timeout: this.timeoutMs,
        cwd: this.workDir,
      }
    );

    this.debug && console.log(`[Midscene] stdout: ${result.stdout}`);
    if (result.stderr) {
      this.debug && console.warn(`[Midscene] stderr: ${result.stderr}`);
    }

    return result;
  }

  /**
   * 连接到指定 URL
   */
  async connect(url: string): Promise<void> {
    this.debug && console.log(`[Midscene] connecting to ${url}`);
    await this.midsceneCmd('connect', [`--url`, url]);
    this.connected = true;
  }

  /**
   * 执行 AI 驱动的 UI 操作（核心方法）
   *
   * @param task - 自然语言描述的操作，如 "click the Submit button"
   *
   * 注意：此方法运行独立的 Midscene 浏览器（与 Playwright page 分离）
   * Midscene 有自己的浏览器实例，我们通过 CLI 命令控制它
   */
  async act(task: string): Promise<void> {
    this.debug && console.log(`[Midscene] act: ${task}`);

    if (!this.connected) {
      throw new Error(
        '[MidsceneHelper] Not connected. Call connect(url) first.'
      );
    }

    try {
      await this.midsceneCmd('act', [`--prompt`, task]);
    } catch (err: any) {
      // Midscene CLI 报错时提供更清晰的错误信息
      const stderr = err.stderr || '';
      const stdout = err.stdout || '';
      const combined = stderr + stdout;

      if (combined.includes('API key') || combined.includes('auth')) {
        throw new Error(
          `[MidsceneHelper] API key error: ${combined.slice(0, 300)}`
        );
      }
      if (combined.includes('timeout') || combined.includes('Timeout')) {
        throw new Error(
          `[MidsceneHelper] Act timeout (${this.timeoutMs}ms): ${task}`
        );
      }
      throw err;
    }
  }

  /**
   * 等待页面出现特定状态
   * @param state - 自然语言描述的期望状态
   */
  async waitForState(state: string): Promise<void> {
    await this.act(`verify: ${state}`);
  }

  /**
   * 获取 Midscene 浏览器截图
   * @returns 截图文件路径
   */
  async takeScreenshot(): Promise<string> {
    const result = await this.midsceneCmd('take_screenshot', []);
    // Midscene 输出截图路径，格式如 "/tmp/midscene-xxx/screenshot.png"
    const match = result.stdout.match(/(\/[\w\-\.\/]+\.png)/);
    return match ? match[1] : '';
  }

  /**
   * 断开 Midscene 连接（浏览器保持运行）
   */
  async disconnect(): Promise<void> {
    if (!this.connected) return;
    try {
      await this.midsceneCmd('disconnect', []);
    } catch {
      // 断开错误通常可忽略
    }
    this.connected = false;
  }

  /**
   * 关闭 Midscene 浏览器（完全关闭）
   */
  async close(): Promise<void> {
    try {
      await this.midsceneCmd('close', []);
    } catch {
      // 关闭错误通常可忽略
    }
    this.connected = false;
  }

  /**
   * 清理临时文件
   */
  cleanup(): void {
    try {
      const files = fs.readdirSync(this.workDir);
      for (const file of files) {
        fs.unlinkSync(path.join(this.workDir, file));
      }
      fs.rmdirSync(this.workDir);
    } catch {
      // 清理错误可忽略
    }
  }

  /**
   * 获取工作目录
   */
  getWorkDir(): string {
    return this.workDir;
  }
}

// ===== Playwright Test 集成 helper =====

/**
 * 在 Playwright test 中使用 Midscene 的简明 API
 *
 * @example
 * ```ts
 * test('Midscene AI 驱动测试', async ({ page }) => {
 *   await midsceneTest(page, async (m) => {
 *     await m.connect('https://example.com');
 *     await m.act('click the get started button');
 *   });
 * });
 * ```
 */
export async function midsceneTest(
  page: Page,
  fn: (m: MidsceneHelper) => Promise<void>,
  options: { skipIfNotConfigured?: boolean } = {}
): Promise<void> {
  try {
    const midscene = await MidsceneHelper.fromPage(page);
    await fn(midscene);
    await midscene.close();
    midscene.cleanup();
  } catch (err: any) {
    if (options.skipIfNotConfigured && err.message.includes('not configured')) {
      test.skip(true, 'Midscene not configured');
    }
    throw err;
  }
}

// ===== skipIfNotConfigured 装饰器 =====

/**
 * 如果 Midscene 未配置则跳过测试
 */
export function skipIfNotConfigured(
  target: any,
  propertyKey: string,
  descriptor: PropertyDescriptor
): void {
  const original = descriptor.value;
  descriptor.value = async function (...args: any[]) {
    if (!MidsceneHelper.isConfigured()) {
      console.log(`[Midscene] Skipping ${propertyKey} — Midscene not configured`);
      return;
    }
    return original.apply(this, args);
  };
}

// ===== 三层架构文档 =====

/**
 * web-tt 推荐的三层测试架构：
 *
 * ```
 * Layer 1: OpenClaw browser tool
 *   - 用途：人工触发、轻量探索、截图
 *   - 优势：无需安装，随时可用
 *   - 劣势：无 test runner、无断言
 *
 * Layer 2: Playwright test runner
 *   - 用途：CI/CD 主力、精确断言、可重复
 *   - 优势：完整断言、并行、trace viewer、codegen
 *   - 劣势：selector 维护成本
 *
 * Layer 3: Midscene aiAct
 *   - 用途：不稳定 selector、复杂流程、探索性测试
 *   - 优势：AI 自动理解页面，无需维护 selector
 *   - 劣势：速度慢（AI 推理）、有费用、不可精确断言
 * ```
 *
 * 使用决策：
 * 1. 需要 CI/CI 精确测试 → Playwright
 * 2. 需要快速探索/截图 → OpenClaw browser
 * 3. selector 不稳定/频繁变动 → Midscene aiAct
 */
