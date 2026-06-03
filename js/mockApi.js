/* ============================================================
   AI 电子书阅读助手 — Mock API 层
   模拟后端接口，支持可配置延迟和错误模拟
   遵循设计文档 10.1 接口清单 + 10.2/10.3 封装规则
   ============================================================ */

import { THINKING_FAST_AND_SLOW, MOCK_GUIDES, MOCK_QUESTIONS, MOCK_SUGGESTIONS } from './mockData.js';

// ── 可配置参数 ──
const config = {
  delayMin: 400,
  delayMax: 2000,
  simulateError: null, // 设为错误码可模拟错误
};

/**
 * 模拟网络延迟
 */
function delay(ms) {
  const t = ms || config.delayMin + Math.random() * (config.delayMax - config.delayMin);
  return new Promise(resolve => setTimeout(resolve, t));
}

/**
 * 统一错误响应格式（设计文档 10.2）
 */
function errorResponse(code, message) {
  return {
    success: false,
    data: null,
    error: { code, message },
  };
}

/**
 * 模拟错误注入
 */
function checkSimulatedError() {
  if (config.simulateError) {
    const errorMap = {
      UPLOAD_ERROR: { code: 'UPLOAD_ERROR', message: '上传失败，请检查网络' },
      PARSE_ERROR: { code: 'PARSE_ERROR', message: '文件解析失败，请确认是有效的 EPUB 文件' },
      CHAPTER_LOAD_FAILED: { code: 'CHAPTER_LOAD_FAILED', message: '章节加载失败，请重试' },
      AI_TIMEOUT: { code: 'AI_TIMEOUT', message: 'AI 响应超时，请重试' },
      AI_RATE_LIMIT: { code: 'AI_RATE_LIMIT', message: '请求过于频繁，请等待 1 分钟后重试' },
      AI_ERROR: { code: 'AI_ERROR', message: '生成失败，请稍后重试' },
      SERVER_ERROR: { code: 'SERVER_ERROR', message: '服务暂时不可用，请稍后重试' },
    };
    const err = errorMap[config.simulateError];
    if (err) return errorResponse(err.code, err.message);
  }
  return null;
}

// ── Mock API 接口 ──

/**
 * POST /api/upload
 * 上传 EPUB 文件 → 解析 → 返回书籍信息
 */
export async function uploadBook(file) {
  // 第一阶段：上传
  await delay(800);
  const simErr = checkSimulatedError();
  if (simErr) return simErr;

  // 第二阶段：解析
  await delay(800);
  const simErr2 = checkSimulatedError();
  if (simErr2) return simErr2;

  // 第三阶段：准备
  await delay(600);

  const book = THINKING_FAST_AND_SLOW;
  return {
    success: true,
    data: {
      bookId: book.bookId,
      title: book.title,
      author: book.author,
      chapters: book.chapters.map(c => ({ id: c.id, title: c.title, index: c.index })),
    },
    error: null,
  };
}

/**
 * GET /api/books/:bookId/chapters/:chapterId
 * 获取章节内容
 */
export async function getChapter(bookId, chapterId) {
  await delay();
  const simErr = checkSimulatedError();
  if (simErr) return simErr;

  const chapter = THINKING_FAST_AND_SLOW.chapters.find(c => c.id === chapterId);
  if (!chapter) {
    return errorResponse('NOT_FOUND', '章节不存在');
  }

  return {
    success: true,
    data: {
      id: chapter.id,
      title: chapter.title,
      content: chapter.content,
    },
    error: null,
  };
}

/**
 * POST /api/books/:bookId/chapters/:chapterId/guide
 * 生成导读卡片
 */
export async function generateGuide(bookId, chapterId) {
  await delay(1200);
  const simErr = checkSimulatedError();
  if (simErr) return simErr;

  const guide = MOCK_GUIDES[chapterId] || MOCK_GUIDES._default;

  return {
    success: true,
    data: guide,
    error: null,
  };
}

/**
 * POST /api/books/:bookId/chapters/:chapterId/questions
 * 生成思考问题
 */
export async function generateQuestions(bookId, chapterId) {
  await delay(1200);
  const simErr = checkSimulatedError();
  if (simErr) return simErr;

  const questions = MOCK_QUESTIONS[chapterId] || MOCK_QUESTIONS._default;

  return {
    success: true,
    data: questions,
    error: null,
  };
}

/**
 * POST /api/books/:bookId/suggest
 * 生成阅读建议
 */
export async function generateSuggestion(bookId, goal) {
  await delay(1500);
  const simErr = checkSimulatedError();
  if (simErr) return simErr;

  // 使用默认建议（根据输入内容 hash 返回不同结果的可能性，这里简化为统一返回）
  const suggestion = MOCK_SUGGESTIONS._default;

  return {
    success: true,
    data: {
      ...suggestion.content,
      goal,
    },
    error: null,
  };
}

// ── 错误模拟工具（供开发调试用）──
export function simulateError(code) {
  config.simulateError = code;
  console.log(`[MockAPI] 已开启错误模拟: ${code}`);
}

export function clearSimulation() {
  config.simulateError = null;
  console.log('[MockAPI] 已关闭错误模拟');
}

// 暴露到 window 用于开发调试
if (typeof window !== 'undefined') {
  window.__mockApi = { simulateError, clearSimulation };
}
