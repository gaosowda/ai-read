/* ============================================================
   AI 电子书阅读助手 — 状态管理
   简单的发布/订阅模式，遵循设计文档 7.1 节状态结构
   ============================================================ */

/**
 * 创建可观察的状态存储器
 */
export function createStore(initialState) {
  let state = deepClone(initialState);
  const listeners = new Set();

  return {
    /** 获取当前状态快照 */
    getState() {
      return state;
    },

    /** 部分更新状态（浅合并顶层 key） */
    setState(partial) {
      const prev = state;
      state = { ...state };

      // 对每个 key 做合并，保持引用稳定
      for (const [key, value] of Object.entries(partial)) {
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          state[key] = { ...state[key], ...value };
        } else {
          state[key] = value;
        }
      }

      // 通知所有订阅者
      for (const fn of listeners) {
        try {
          fn(state, prev);
        } catch (e) {
          console.error('[Store] listener error:', e);
        }
      }
    },

    /** 订阅状态变化，返回取消订阅函数 */
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    /** 重置为初始状态 */
    reset() {
      state = deepClone(initialState);
    },
  };
}

/**
 * 深拷贝
 */
function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * 应用初始化状态（遵循设计文档 7.1 节）
 */
export function getInitialState() {
  return {
    // 应用级别
    page: 'upload', // 'upload' | 'reading'

    // 上传相关
    upload: {
      status: 'idle', // 'idle' | 'uploading' | 'parsing' | 'preparing' | 'success' | 'error'
      progress: 0,
      fileName: null,
      errorMessage: null,
      errorCode: null,
    },

    // 书籍数据
    book: {
      id: null,
      title: null,
      author: null,
      chapters: [],
      currentChapterId: null,
    },

    // 章节内容
    chapterContent: {}, // { [chapterId]: { status, content, error } }

    // AI 生成结果缓存
    guides: {}, // { [chapterId]: { status, cards: [...] } }
    questions: {}, // { [chapterId]: { status, items: [...] } }
    suggestions: {}, // { [hash]: { status, content: {...} } }

    // AI 面板 UI
    aiPanel: {
      activeTab: 'guide', // 'guide' | 'questions' | 'suggestions'
      suggestionInput: '',
    },

    // UI 状态
    ui: {
      tocOpen: true,
      aiPanelOpen: true,
      breakpoint: 'desktop', // 'desktop' | 'tablet' | 'mobile'
      mobileDrawer: null, // 'toc' | 'ai' | null
      toasts: [],
    },
  };
}
