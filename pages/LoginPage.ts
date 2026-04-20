/**
 * 示例：登录页面 Page Object
 * 
 * 参考 templates/page-template.ts
 * 实际使用时复制此文件到 pages/ 目录并按需修改
 */

export class LoginPage {
  // ========== 选择器 ==========
  private selectors = {
    // 表单
    emailInput: '[data-testid="email-input"]',
    passwordInput: '[data-testid="password-input"]',
    submitBtn: '[data-testid="login-submit"]',
    
    // 错误提示
    emailError: '[data-testid="email-error"]',
    passwordError: '[data-testid="password-error"]',
    formError: '[data-testid="form-error"]',
    
    // 链接
    forgotPasswordLink: 'a[href="/forgot-password"]',
    signupLink: 'a[href="/signup"]',
    
    // Logo
    logo: '[data-testid="logo"]',
  };

  constructor(private browser: BrowserTool) {}

  // ========== 页面操作 ==========

  /**
   * 导航到登录页
   */
  async goto(baseUrl?: string) {
    const url = baseUrl ? `${baseUrl}/login` : '/login';
    await this.browser.navigate(url);
    return this;
  }

  /**
   * 填写邮箱
   */
  async fillEmail(email: string) {
    await this.browser.act(`fill email ${email}`);
    return this;
  }

  /**
   * 填写密码
   */
  async fillPassword(password: string) {
    await this.browser.act(`fill password ${password}`);
    return this;
  }

  /**
   * 执行登录
   */
  async login(email: string, password: string) {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.submit();
    return this;
  }

  /**
   * 点击提交按钮
   */
  async submit() {
    await this.browser.act("click submit button");
    return this;
  }

  // ========== 断言 ==========

  /**
   * 期望显示邮箱错误
   */
  async expectEmailError(text?: string) {
    await this.browser.wait(`@${this.selectors.emailError}`);
    if (text) {
      const errorText = await this.browser.get(`text @${this.selectors.emailError}`);
      if (!errorText.includes(text)) {
        throw new Error(`Expected email error "${text}", got "${errorText}"`);
      }
    }
    return this;
  }

  /**
   * 期望显示表单级错误
   */
  async expectFormError(text: string) {
    await this.browser.wait(`text ${text}`);
    return this;
  }

  /**
   * 期望登录成功，跳转到 dashboard
   */
  async expectLoginSuccess(dashboardPath: string = '/dashboard') {
    await this.browser.wait(`url **${dashboardPath}**`);
    return this;
  }

  /**
   * 期望页面包含忘记密码链接
   */
  async expectForgotPasswordLink() {
    const visible = await this.browser.isVisible(`@${this.selectors.forgotPasswordLink}`);
    if (!visible) throw new Error('Forgot password link not found');
    return this;
  }
}
