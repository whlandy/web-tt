/**
 * viewports.ts — 视口配置 + 暗色模式
 *
 * 用于 Playwright visual regression 测试
 */

export type ViewportConfig = {
  name: string;
  width: number;
  height: number;
  device?: string;
  hasTouch?: boolean;
  isMobile?: boolean;
};

// ===== 标准视口 =====
export const VIEWPORTS: Record<string, ViewportConfig> = {
  desktop: {
    name: 'Desktop',
    width: 1920,
    height: 1080,
  },
  desktop_hd: {
    name: 'Desktop HD',
    width: 1280,
    height: 720,
  },
  desktop_4k: {
    name: 'Desktop 4K',
    width: 3840,
    height: 2160,
  },
  tablet: {
    name: 'Tablet',
    width: 768,
    height: 1024,
    isMobile: false,
  },
  tablet_landscape: {
    name: 'Tablet Landscape',
    width: 1024,
    height: 768,
    isMobile: false,
  },
  mobile: {
    name: 'Mobile',
    width: 375,
    height: 667,
    isMobile: true,
    hasTouch: true,
  },
  mobile_large: {
    name: 'Mobile Large',
    width: 414,
    height: 896,
    isMobile: true,
    hasTouch: true,
  },
  mobile_small: {
    name: 'Mobile Small',
    width: 320,
    height: 568,
    isMobile: true,
    hasTouch: true,
  },
};

// ===== Playwright 设备映射 =====
export const DEVICES = {
  'iPhone 12': { name: 'iPhone 12', width: 390, height: 844, isMobile: true, hasTouch: true },
  'iPhone 12 Pro Max': { name: 'iPhone 12 Pro Max', width: 428, height: 926, isMobile: true, hasTouch: true },
  'Pixel 5': { name: 'Pixel 5', width: 393, height: 851, isMobile: true, hasTouch: true },
  'iPad Pro 11': { name: 'iPad Pro 11', width: 834, height: 1194, isMobile: false, hasTouch: true },
  'iPad Air': { name: 'iPad Air', width: 820, height: 1180, isMobile: false, hasTouch: true },
} as const;

// ===== 颜色模式 =====
export type ColorScheme = 'light' | 'dark' | 'no-preference';
export type ReducedMotion = 'reduce' | 'no-preference';

export interface BrowserPermissions {
  geolocation?: 'granted' | 'denied' | 'prompt';
  notifications?: 'granted' | 'denied' | 'prompt';
}

// ===== 视口组 =====
export const VIEWPORT_GROUPS = {
  /**
   * 基础响应式测试组（推荐）
   */
  responsive: ['desktop', 'tablet', 'mobile'],

  /**
   * 完整桌面组
   */
  desktop_only: ['desktop', 'desktop_hd', 'desktop_4k'],

  /**
   * 完整移动组
   */
  mobile_only: ['mobile', 'mobile_large', 'mobile_small'],

  /**
   * 平板组
   */
  tablet_only: ['tablet', 'tablet_landscape'],

  /**
   * 全覆盖组
   */
  all: ['desktop', 'tablet', 'mobile'],
} as const;

// ===== 辅助函数 =====

/**
 * 获取视口配置
 */
export function getViewport(name: string): ViewportConfig {
  const config = VIEWPORTS[name];
  if (!config) {
    throw new Error(`Unknown viewport: ${name}. Available: ${Object.keys(VIEWPORTS).join(', ')}`);
  }
  return config;
}

/**
 * 获取 Playwright BrowserContextOptions
 */
export function getViewportBrowserOptions(name: string, colorScheme: ColorScheme = 'light') {
  const vp = getViewport(name);
  return {
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 2, // Retina
    ...(vp.isMobile !== undefined && { isMobile: vp.isMobile }),
    colorScheme,
    permissions: [],
  };
}

/**
 * 生成 snapshot 名称（用于 toHaveScreenshot）
 */
export function snapshotName(url: string, viewport: string, colorScheme: ColorScheme = 'light') {
  const urlSlug = url.replace(/[^a-z0-9]/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return `${urlSlug}--${viewport}${colorScheme !== 'light' ? `--${colorScheme}` : ''}`;
}

/**
 * 截取 body 样式（用于排除动态内容）
 */
export function getScreenshotOptions(page: any, options: {
  fullPage?: boolean;
  mask?: any[];
  animations?: 'disabled' | 'enabled';
} = {}) {
  return {
    fullPage: options.fullPage ?? false,
    animations: options.animations ?? 'disabled',
    mask: options.mask ?? [],
  };
}
