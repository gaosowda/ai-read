/* ============================================================
   AI 电子书阅读助手 — 应用入口
   初始化状态管理、页面切换、组件串联
   ============================================================ */

import { createStore, getInitialState } from './store.js';
import { initUploadPage } from './upload.js';
import { initReaderPage } from './reader.js';
import { $ } from './utils.js';

// ── 初始化 store ──
const store = createStore(getInitialState());

// ── DOM 引用 ──
const uploadPage = $('#upload-page');
const readerPage = $('#reader-page');

// ── 页面切换 ──
function switchPage(pageName) {
  if (pageName === 'reading') {
    uploadPage.classList.remove('active');
    readerPage.classList.add('active');
  } else {
    readerPage.classList.remove('active');
    uploadPage.classList.add('active');
  }
  store.setState({ page: pageName });
}

// ── 初始化阅读页 ──
const reader = initReaderPage(store);

// ── 上传成功回调 ──
function onUploadSuccess(bookData) {
  // 先切换到阅读页
  switchPage('reading');

  // 加载书籍数据
  reader.loadBook(bookData);
}

// ── 初始化上传页 ──
initUploadPage(store, onUploadSuccess);

// ── 开发调试：暴露 store 和工具到 window ──
if (typeof window !== 'undefined') {
  window.__store = store;
  window.__reader = reader;
  console.log('[App] AI 电子书阅读助手已就绪');
  console.log('[App] 调试命令:');
  console.log('  __store.getState()  - 查看当前状态');
  console.log('  __mockApi.simulateError("AI_TIMEOUT") - 模拟 AI 超时错误');
  console.log('  __mockApi.clearSimulation() - 清除错误模拟');
}
