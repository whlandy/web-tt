/**
 * Page Object 模板
 * 
 * 用法：复制此文件到 pages/ 目录，按需修改
 * 
 * 命名规范：
 * - 文件名：PascalCase + Page.ts (如 UserListPage.ts)
 * - 类名：与文件名相同
 * - 方法名：小写 + 驼峰 (如 gotoLogin, expectError)
 */

export class PageTemplate {
  // ========== 选择器集中管理 ==========
  private selectors = {
    // 主容器
    root: '[data-testid="page-root"]',
    
    // 表单元素
    emailInput: '[data-testid="email"]',
    passwordInput: '[data-testid="password"]',
    submitBtn: '[data-testid="submit"]',
    
    // 反馈
    errorMsg: '[data-testid="error-message"]',
    successMsg: '[data-testid="success-message"]',
    
    // 导航
    navLink: 'nav a',
    
    // 通用
    loadingSpinner: '[data-testid="loading"]',
  };

  constructor(private browser: BrowserTool) {}

  // ========== 页面操作 ==========

  /**
   * 导航到页面
   */
  async goto(path: string = '/') {
    await this.browser.navigate(path);
    await this.waitForLoad();
    return this;
  }

  /**
   * 等待页面加载完成
   */
  async waitForLoad() {
    await this.browser.wait(`@loading`, { state: 'hidden' });
    return this;
  }

  /**
   * 填写表单
   */
  async fillForm(data: Record<string, string>) {
    for (const [field, value] of Object.entries(data)) {
      await this.browser.act(`fill ${field} ${value}`);
    }
    return this;
  }

  /**
   * 提交表单
   */
  async submit() {
    await this.browser.act("click submit button");
    return this;
  }

  // ========== 断言方法 ==========

  /**
   * 期望出现错误信息
   */
  async expectError(text: string) {
    await this.browser.wait(`text ${text}`);
    return this;
  }

  /**
   * 期望出现成功信息
   */
  async expectSuccess(text: string) {
    await this.browser.wait(`text ${text}`);
    return this;
  }

  /**
   * 期望 URL 包含某路径
   */
  async expectUrl(path: string) {
    await this.browser.wait(`url **${path}**`);
    return this;
  }

  // ========== 工具方法 ==========

  /**
   * 获取页面标题
   */
  async getTitle(): Promise<string> {
    return this.browser.get("title");
  }

  /**
   * 检查元素是否可见
   */
  async isVisible(selector: string): Promise<boolean> {
    return this.browser.isVisible(selector);
  }

  /**
   * 点击元素
   */
  async click(selector: string) {
    await this.browser.act(`click ${selector}`);
    return this;
  }
}
