/* ============================================================
   AI 电子书阅读助手 — 工具函数
   ============================================================ */

/**
 * 通过 CSS 选择器查找单个元素
 */
export function $(selector, parent = document) {
  return parent.querySelector(selector);
}

/**
 * 通过 CSS 选择器查找所有元素
 */
export function $$(selector, parent = document) {
  return Array.from(parent.querySelectorAll(selector));
}

/**
 * 创建元素并设置属性
 */
export function createElement(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (key === 'className') {
      el.className = val;
    } else if (key === 'dataset') {
      Object.assign(el.dataset, val);
    } else if (key.startsWith('on') && typeof val === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (key === 'style' && typeof val === 'object') {
      Object.assign(el.style, val);
    } else if (key === 'html') {
      el.innerHTML = val;
    } else {
      el.setAttribute(key, val);
    }
  }
  for (const child of children) {
    if (typeof child === 'string') {
      el.appendChild(document.createTextNode(child));
    } else if (child instanceof Node) {
      el.appendChild(child);
    }
  }
  return el;
}

/**
 * HTML 转义（防 XSS）
 */
export function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

/**
 * 防抖
 */
export function debounce(fn, delay = 300) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * 文件校验：检查是否为 .epub 文件
 */
export function validateEpubFile(file) {
  const errors = [];

  // 检查文件扩展名
  const name = file.name.toLowerCase();
  const isEpub = name.endsWith('.epub');
  const mimeType = file.type;
  const validMime = mimeType === 'application/epub+zip' || mimeType === '';

  if (!isEpub && !validMime) {
    errors.push({
      code: 'INVALID_FORMAT',
      message: '仅支持 EPUB 格式',
    });
  }

  // 检查文件大小（50MB）
  const maxSize = 50 * 1024 * 1024;
  if (file.size > maxSize) {
    errors.push({
      code: 'FILE_TOO_LARGE',
      message: '文件过大，请选择 50MB 以内的文件',
    });
  }

  // 检查空文件
  if (file.size === 0) {
    errors.push({
      code: 'EMPTY_FILE',
      message: '文件为空，请选择有效的 EPUB 文件',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

/**
 * 生成唯一 ID
 */
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

/**
 * 检测断点
 */
export function getBreakpoint() {
  const width = window.innerWidth;
  if (width >= 1024) return 'desktop';
  if (width >= 768) return 'tablet';
  return 'mobile';
}

/**
 * 节流
 */
export function throttle(fn, delay = 100) {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last >= delay) {
      last = now;
      fn.apply(this, args);
    }
  };
}
