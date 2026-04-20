/**
 * Core Web Vitals 采集工具
 * 
 * 使用 browser evaluate 注入 PerformanceObserver
 * 采集 LCP, CLS, INP, FCP, TTFB
 */

export interface WebVitals {
  LCP: number;   // Largest Contentful Paint (ms)
  CLS: number;   // Cumulative Layout Shift
  INP: number;   // Interaction to Next Paint (ms)
  FCP: number;   // First Contentful Paint (ms)
  TTFB: number;  // Time to First Byte (ms)
}

/**
 * 采集 Web Vitals
 * 
 * 在 browser navigate 之后调用：
 * 
 * ```bash
 * browser evaluate "<vitals code>"
 * ```
 */
export const vitalsScript = `
(() => {
  const results = {};
  
  // FCP
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.name === 'first-contentful-paint') {
        results.FCP = entry.startTime;
      }
    }
  }).observe({ type: 'paint', buffered: true });
  
  // LCP
  new PerformanceObserver((list) => {
    const entries = list.getEntries();
    if (entries.length > 0) {
      const last = entries[entries.length - 1];
      results.LCP = last.startTime;
    }
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  
  // CLS
  let clsValue = 0;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (!(entry as any).hadRecentInput) {
        clsValue += (entry as any).value;
      }
    }
    results.CLS = clsValue;
  }).observe({ type: 'layout-shift', buffered: true });
  
  // TTFB
  const ttfb = performance.getEntriesByType('navigation')[0]?.responseStart;
  if (ttfb) results.TTFB = ttfb;
  
  // INP (Interaction to Next Paint)
  let inpValue = 0;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.interactionId) {
        const duration = entry.processingStart - entry.startTime;
        if (duration > inpValue) inpValue = duration;
      }
    }
    results.INP = inpValue;
  }).observe({ type: 'event', buffered: true, entryTypes: ['event'] });
  
  // 返回结果
  setTimeout(() => {
    window.__WEB_VITALS = results;
  }, 1000);
  
  return 'Vitals collection started';
})()
`;

/**
 * 读取已采集的 Web Vitals
 */
export const readVitalsScript = `window.__WEB_VITALS || {}`;

/**
 * 验收阈值 (Web Vitals Good/Needs Improvement/Poor)
 */
export const vitalsThresholds = {
  LCP: { good: 2500, poor: 4000 },      // ms
  CLS: { good: 0.1, poor: 0.25 },     // score
  INP: { good: 200, poor: 500 },       // ms
  FCP: { good: 1800, poor: 3000 },     // ms
  TTFB: { good: 800, poor: 1800 },     // ms
};

/**
 * 判断 vitals 是否达标
 */
export function checkVitals(vitals: Partial<WebVitals>) {
  const results: Record<string, { value: number; status: 'good' | 'needs-improvement' | 'poor' }> = {};
  
  for (const [key, threshold] of Object.entries(vitalsThresholds)) {
    const value = vitals[key as keyof WebVitals];
    if (value !== undefined) {
      let status: 'good' | 'needs-improvement' | 'poor' = 'good';
      if (value > threshold.poor) status = 'poor';
      else if (value > threshold.good) status = 'needs-improvement';
      results[key] = { value, status };
    }
  }
  
  return results;
}

/**
 * 格式化 vitals 输出
 */
export function formatVitals(vitals: Partial<WebVitals>): string {
  const checked = checkVitals(vitals);
  const lines = Object.entries(checked).map(([key, { value, status }]) => {
    const icon = status === 'good' ? '✓' : status === 'needs-improvement' ? '⚠' : '✗';
    return `  ${icon} ${key}: ${value.toFixed(0)}ms`;
  });
  return lines.join('\n');
}
