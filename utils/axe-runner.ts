/**
 * Accessibility Audit — axe-core 封装
 * 
 * 使用 browser evaluate 注入 axe-core 并执行检查
 */

export interface AxeViolation {
  id: string;
  impact: 'critical' | 'serious' | 'moderate' | 'minor';
  description: string;
  help: string;
  helpUrl: string;
  nodes: AxeNode[];
}

export interface AxeNode {
  target: string[];
  html: string;
  impact: string;
  message: string;
}

export interface AxeResults {
  violations: AxeViolation[];
  passes: number;
  timestamp: string;
}

/**
 * 注入并运行 axe-core
 * 
 * 用法：
 * 1. browser evaluate "<axeInitScript>"
 * 2. browser evaluate "<axeRunScript>"
 * 3. browser evaluate "window.__AXE_RESULTS"
 */
export const axeInitScript = `
(() => {
  if (window.axe) {
    window.__AXE_RESULTS = null;
    return 'axe already loaded';
  }
  
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/axe-core@4.9.0/axe.min.js';
  script.onload = () => { window.__AXE_RESULTS = null; };
  document.head.appendChild(script);
  return 'loading axe-core...';
})()
`;

export const axeRunScript = `
(() => {
  if (!window.axe) {
    return 'axe not loaded yet';
  }
  
  return window.axe.run()
    .then(results => {
      window.__AXE_RESULTS = {
        violations: results.violations,
        passes: results.passes?.length || 0,
        timestamp: new Date().toISOString()
      };
      return 'axe complete';
    })
    .catch(err => {
      window.__AXE_RESULTS = { error: err.message };
      return 'axe error: ' + err.message;
    });
})()
`;

export const axeReadScript = `window.__AXE_RESULTS`;

/**
 * 格式化 axe 结果为可读报告
 */
export function formatAxeReport(results: AxeResults): string {
  if (!results || results.error) {
    return `⚠️ axe 运行失败: ${results?.error || 'unknown'}`;
  }
  
  const { violations, passes } = results;
  
  if (violations.length === 0) {
    return `✅ 无障碍检查通过 (${passes} 项检查)`;
  }
  
  // 按 impact 分组
  const byImpact = {
    critical: violations.filter(v => v.impact === 'critical'),
    serious: violations.filter(v => v.impact === 'serious'),
    moderate: violations.filter(v => v.impact === 'moderate'),
    minor: violations.filter(v => v.impact === 'minor'),
  };
  
  const lines: string[] = [];
  
  if (byImpact.critical.length > 0) {
    lines.push(`❌ Critical (必须修复): ${byImpact.critical.length}`);
    for (const v of byImpact.critical) {
      lines.push(`   - ${v.help} (${v.id})`);
    }
  }
  
  if (byImpact.serious.length > 0) {
    lines.push(`⚠️ Serious: ${byImpact.serious.length}`);
    for (const v of byImpact.serious) {
      lines.push(`   - ${v.help} (${v.id})`);
    }
  }
  
  if (byImpact.moderate.length > 0) {
    lines.push(`⚡ Moderate: ${byImpact.moderate.length}`);
  }
  
  if (byImpact.minor.length > 0) {
    lines.push(`ℹ️ Minor: ${byImpact.minor.length}`);
  }
  
  lines.push('');
  lines.push(`详情: ${violations[0]?.helpUrl || 'https://axe-core.org'}`);
  
  return lines.join('\n');
}

/**
 * WCAG AA 关键检查项
 */
export const wcagAAChecks = [
  { id: 'color-contrast', name: '颜色对比度', level: 'AA' },
  { id: 'label', name: '表单标签', level: 'A' },
  { id: 'aria-label', name: 'ARIA 标签', level: 'A' },
  { id: 'image-alt', name: '图片 alt 文本', level: 'A' },
  { id: 'link-name', name: '链接名称', level: 'A' },
  { id: 'button-name', name: '按钮名称', level: 'A' },
  { id: 'heading-order', name: '标题顺序', level: 'AA' },
  { id: 'region', name: '页面区域', level: 'AA' },
];
