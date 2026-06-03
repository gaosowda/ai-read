/* ============================================================
   AI 电子书阅读助手 — 阅读页控制器
   目录栏 / 正文区 / AI 面板 / 响应式 / 折叠动画
   ============================================================ */

import { $, $$, escapeHtml, getBreakpoint, generateId, debounce } from './utils.js';
import { getChapter, generateGuide, generateQuestions, generateSuggestion } from './mockApi.js';

/**
 * 初始化阅读页
 * @param {object} store
 */
export function initReaderPage(store) {
  // ── DOM 引用 ──
  const topbarBookTitle = $('#topbar-book-title');
  const topbarChapterTitle = $('#topbar-chapter-title');
  const tocToggleBtn = $('#toc-toggle-btn');
  const aiToggleBtn = $('#ai-toggle-btn');
  const tocSidebar = $('#toc-sidebar');
  const tocList = $('#toc-list');
  const tocEmpty = $('#toc-empty');
  const readerContent = $('#main-content');
  const chapterContent = $('#chapter-content');
  const contentSkeleton = $('#content-skeleton');
  const contentPlaceholder = $('#content-placeholder');
  const contentError = $('#content-error');
  const aiPanel = $('#ai-panel');
  const overlayBackdrop = $('#overlay-backdrop');
  const mobileAiDrawer = $('#mobile-ai-drawer');
  const mobileAiClose = $('#mobile-ai-close');
  const mobileAiContent = $('#mobile-ai-content');

  // ── 状态引用 ──
  let state = store.getState();
  let currentChapterId = null;

  // ── 订阅 store 变化 ──
  store.subscribe((newState, oldState) => {
    state = newState;

    // UI 状态变化
    if (newState.ui !== oldState.ui) {
      updateUIState(newState.ui);
    }

    // AI Panel tab 变化
    if (newState.aiPanel !== oldState.aiPanel) {
      if (newState.aiPanel.activeTab !== oldState.aiPanel?.activeTab) {
        switchTab(newState.aiPanel.activeTab);
      }
    }
  });

  // ════════════════════════════════════════════════════════════
  // 初始化：加载书籍数据
  // ════════════════════════════════════════════════════════════

  function loadBook(bookData) {
    store.setState({
      book: {
        id: bookData.bookId,
        title: bookData.title,
        author: bookData.author,
        chapters: bookData.chapters,
        currentChapterId: null,
      },
    });

    // 渲染顶栏
    topbarBookTitle.textContent = bookData.title;

    // 渲染目录
    renderTOC(bookData.chapters);

    // 自动加载第一章
    if (bookData.chapters.length > 0) {
      selectChapter(bookData.chapters[0].id);
    }
  }

  // ════════════════════════════════════════════════════════════
  // 目录栏
  // ════════════════════════════════════════════════════════════

  function renderTOC(chapters) {
    tocList.innerHTML = '';

    if (!chapters || chapters.length === 0) {
      tocEmpty.classList.remove('hidden');
      return;
    }

    tocEmpty.classList.add('hidden');

    chapters.forEach((ch) => {
      const btn = document.createElement('button');
      btn.className = 'toc-item';
      btn.textContent = ch.title;
      btn.dataset.chapterId = ch.id;
      btn.setAttribute('role', 'menuitem');
      btn.addEventListener('click', () => selectChapter(ch.id));
      tocList.appendChild(btn);
    });

    // 键盘导航
    tocList.addEventListener('keydown', handleTocKeyboard);
  }

  function handleTocKeyboard(e) {
    const items = $$('.toc-item', tocList);
    const current = document.activeElement;
    const idx = items.indexOf(current);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = items[Math.min(idx + 1, items.length - 1)];
      if (next) next.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = items[Math.max(idx - 1, 0)];
      if (prev) prev.focus();
    }
  }

  function highlightTocItem(chapterId) {
    $$('.toc-item', tocList).forEach((item) => {
      if (item.dataset.chapterId === chapterId) {
        item.classList.add('active');
        // 滚动到可见区域
        item.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else {
        item.classList.remove('active');
      }
    });
  }

  // ════════════════════════════════════════════════════════════
  // 章节选择与内容加载
  // ════════════════════════════════════════════════════════════

  async function selectChapter(chapterId) {
    if (currentChapterId === chapterId) return;

    currentChapterId = chapterId;
    store.setState({ book: { currentChapterId: chapterId } });

    // 更新目录高亮
    highlightTocItem(chapterId);

    // 更新顶栏标题
    const ch = state.book.chapters.find(c => c.id === chapterId);
    if (ch) topbarChapterTitle.textContent = ch.title;

    // 显示骨架屏
    showSkeleton();

    // 检查缓存
    const cached = state.chapterContent[chapterId];
    if (cached && cached.status === 'success') {
      renderChapterContent(cached.content, ch?.title || '');
      updateAIPanelForChapter(chapterId);
      return;
    }

    // 请求章节内容
    store.setState({
      chapterContent: {
        ...state.chapterContent,
        [chapterId]: { status: 'loading', content: null, error: null },
      },
    });

    try {
      const result = await getChapter(state.book.id, chapterId);

      if (result.success) {
        store.setState({
          chapterContent: {
            ...state.chapterContent,
            [chapterId]: { status: 'success', content: result.data.content, error: null },
          },
        });
        renderChapterContent(result.data.content, result.data.title);
        updateAIPanelForChapter(chapterId);
      } else {
        throw result.error;
      }
    } catch (err) {
      store.setState({
        chapterContent: {
          ...state.chapterContent,
          [chapterId]: { status: 'error', content: null, error: err?.message || '章节加载失败' },
        },
      });
      showContentError(err?.message || '章节加载失败，请重试', chapterId);
    }
  }

  function showSkeleton() {
    chapterContent.classList.add('hidden');
    contentPlaceholder.classList.add('hidden');
    contentError.classList.add('hidden');
    contentSkeleton.classList.remove('hidden');

    // 生成 5 行骨架
    contentSkeleton.innerHTML = Array.from({ length: 5 }, (_, i) => {
      const width = [90, 85, 70, 80, 60][i];
      return `<div class="skeleton-line" style="width: ${width}%"></div>`;
    }).join('');

    // 滚动到顶部
    readerContent.scrollTop = 0;
  }

  function renderChapterContent(content, title) {
    contentSkeleton.classList.add('hidden');
    contentPlaceholder.classList.add('hidden');
    contentError.classList.add('hidden');
    chapterContent.classList.remove('hidden');

    chapterContent.innerHTML = `
      <h1 class="chapter-content__title">${escapeHtml(title)}</h1>
      ${content}
    `;

    // 滚动到顶部
    readerContent.scrollTop = 0;
  }

  function showContentError(msg, chapterId) {
    contentSkeleton.classList.add('hidden');
    chapterContent.classList.add('hidden');
    contentPlaceholder.classList.add('hidden');
    contentError.classList.remove('hidden');

    contentError.innerHTML = `
      <p class="content-error__msg">${escapeHtml(msg)}</p>
      <button class="btn btn--outline btn--retry" data-retry="${chapterId}">↻ 重试</button>
    `;

    // 绑定重试按钮
    const retryBtn = $('[data-retry]', contentError);
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        selectChapter(chapterId);
      });
    }
  }

  // ════════════════════════════════════════════════════════════
  // AI 面板
  // ════════════════════════════════════════════════════════════

  function updateAIPanelForChapter(chapterId) {
    // 重置到初始状态
    const guideCache = state.guides[chapterId];
    const questionsCache = state.questions[chapterId];

    if (guideCache && guideCache.status === 'success') {
      renderGuideCards(guideCache.cards);
    } else {
      showGuideInitial();
    }

    if (questionsCache && questionsCache.status === 'success') {
      renderQuestionItems(questionsCache.items);
    } else {
      showQuestionsInitial();
    }

    // 建议 Tab 保持输入框状态不变

    // 移动端同步内容
    if (getBreakpoint() === 'mobile') {
      syncMobileAIContent();
    }
  }

  // ── Tab 切换 ──
  function switchTab(tabName) {
    // 更新 Tab 按钮
    $$('.ai-panel__tab').forEach((tab) => {
      const isActive = tab.dataset.tab === tabName;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', isActive);
    });

    // 更新内容区
    $$('.ai-panel__tab-content').forEach((panel) => {
      panel.classList.remove('active');
    });

    const targetPanel = $(`#panel-${tabName}`);
    if (targetPanel) {
      targetPanel.classList.add('active');
    }
  }

  // ── Tab 按钮点击 ──
  $$('.ai-panel__tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const tabName = tab.dataset.tab;
      store.setState({ aiPanel: { activeTab: tabName } });
    });
  });

  // ════════════════════════════════════════════════════════════
  // 导读
  // ════════════════════════════════════════════════════════════

  const guideInitial = $('#guide-initial');
  const guideLoading = $('#guide-loading');
  const guideResults = $('#guide-results');
  const guideError = $('#guide-error');
  const guideGenerateBtn = $('#guide-generate-btn');

  guideGenerateBtn.addEventListener('click', () => generateGuideForChapter());

  function showGuideInitial() {
    guideInitial.classList.remove('hidden');
    guideLoading.classList.add('hidden');
    guideResults.classList.add('hidden');
    guideError.classList.add('hidden');
  }

  function showGuideLoading() {
    guideInitial.classList.add('hidden');
    guideLoading.classList.remove('hidden');
    guideResults.classList.add('hidden');
    guideError.classList.add('hidden');
    guideLoading.innerHTML = `
      <div class="spinner" aria-hidden="true"></div>
      <p>正在生成导读...</p>
    `;
  }

  function showGuideError(msg) {
    guideInitial.classList.add('hidden');
    guideLoading.classList.add('hidden');
    guideResults.classList.add('hidden');
    guideError.classList.remove('hidden');
    guideError.innerHTML = `
      <p>${escapeHtml(msg)}</p>
      <button class="btn btn--outline btn--retry" id="guide-retry-btn">↻ 重试</button>
    `;
    $('#guide-retry-btn').addEventListener('click', () => generateGuideForChapter());
  }

  function renderGuideCards(cards) {
    guideInitial.classList.add('hidden');
    guideLoading.classList.add('hidden');
    guideError.classList.add('hidden');
    guideResults.classList.remove('hidden');

    guideResults.innerHTML = cards.map((card) => `
      <div class="guide-card" role="article">
        <span class="guide-card__label">${escapeHtml(card.label)}</span>
        <p class="guide-card__text">${escapeHtml(card.content)}</p>
      </div>
    `).join('');
  }

  async function generateGuideForChapter() {
    if (!currentChapterId) return;

    showGuideLoading();
    store.setState({
      guides: {
        ...state.guides,
        [currentChapterId]: { status: 'generating', cards: [] },
      },
    });

    try {
      const result = await generateGuide(state.book.id, currentChapterId);

      if (result.success) {
        const cards = result.data.cards;
        store.setState({
          guides: {
            ...state.guides,
            [currentChapterId]: { status: 'success', cards },
          },
        });
        renderGuideCards(cards);
        syncMobileAIContent();
      } else {
        throw result.error;
      }
    } catch (err) {
      const msg = err?.message || '导读生成失败，请稍后重试';
      store.setState({
        guides: {
          ...state.guides,
          [currentChapterId]: { status: 'error', cards: [] },
        },
      });
      showGuideError(msg);
    }
  }

  // ════════════════════════════════════════════════════════════
  // 思考问题
  // ════════════════════════════════════════════════════════════

  const questionsInitial = $('#questions-initial');
  const questionsLoading = $('#questions-loading');
  const questionsResults = $('#questions-results');
  const questionsError = $('#questions-error');
  const questionsGenerateBtn = $('#questions-generate-btn');

  questionsGenerateBtn.addEventListener('click', () => generateQuestionsForChapter());

  function showQuestionsInitial() {
    questionsInitial.classList.remove('hidden');
    questionsLoading.classList.add('hidden');
    questionsResults.classList.add('hidden');
    questionsError.classList.add('hidden');
  }

  function showQuestionsLoading() {
    questionsInitial.classList.add('hidden');
    questionsLoading.classList.remove('hidden');
    questionsResults.classList.add('hidden');
    questionsError.classList.add('hidden');
    questionsLoading.innerHTML = `
      <div class="spinner" aria-hidden="true"></div>
      <p>正在生成思考问题...</p>
    `;
  }

  function showQuestionsError(msg) {
    questionsInitial.classList.add('hidden');
    questionsLoading.classList.add('hidden');
    questionsResults.classList.add('hidden');
    questionsError.classList.remove('hidden');
    questionsError.innerHTML = `
      <p>${escapeHtml(msg)}</p>
      <button class="btn btn--outline btn--retry" id="questions-retry-btn">↻ 重试</button>
    `;
    $('#questions-retry-btn').addEventListener('click', () => generateQuestionsForChapter());
  }

  function renderQuestionItems(items) {
    questionsInitial.classList.add('hidden');
    questionsLoading.classList.add('hidden');
    questionsError.classList.add('hidden');
    questionsResults.classList.remove('hidden');

    const typeLabels = {
      understanding: '理解类',
      reflection: '反思类',
      connection: '联系类',
    };

    questionsResults.innerHTML = items.map((item) => `
      <div class="question-item">
        <span class="question-item__type question-item__type--${item.type}">
          ${typeLabels[item.type] || item.type}
        </span>
        <p class="question-item__text">${escapeHtml(item.question)}</p>
      </div>
    `).join('');
  }

  async function generateQuestionsForChapter() {
    if (!currentChapterId) return;

    showQuestionsLoading();
    store.setState({
      questions: {
        ...state.questions,
        [currentChapterId]: { status: 'generating', items: [] },
      },
    });

    try {
      const result = await generateQuestions(state.book.id, currentChapterId);

      if (result.success) {
        const items = result.data.items;
        store.setState({
          questions: {
            ...state.questions,
            [currentChapterId]: { status: 'success', items },
          },
        });
        renderQuestionItems(items);
        syncMobileAIContent();
      } else {
        throw result.error;
      }
    } catch (err) {
      const msg = err?.message || '问题生成失败，请稍后重试';
      store.setState({
        questions: {
          ...state.questions,
          [currentChapterId]: { status: 'error', items: [] },
        },
      });
      showQuestionsError(msg);
    }
  }

  // ════════════════════════════════════════════════════════════
  // 阅读建议
  // ════════════════════════════════════════════════════════════

  const suggestionInput = $('#suggestion-input');
  const suggestionSubmitBtn = $('#suggestions-submit-btn');
  const suggestionsLoading = $('#suggestions-loading');
  const suggestionsResults = $('#suggestions-results');
  const suggestionsError = $('#suggestions-error');

  // 输入框事件
  suggestionInput.addEventListener('input', () => {
    const hasValue = suggestionInput.value.trim().length > 0;
    suggestionSubmitBtn.disabled = !hasValue;
    store.setState({ aiPanel: { suggestionInput: suggestionInput.value } });
  });

  suggestionSubmitBtn.addEventListener('click', () => generateSuggestion());

  function showSuggestionsLoading() {
    suggestionsResults.classList.add('hidden');
    suggestionsError.classList.add('hidden');
    suggestionsLoading.classList.remove('hidden');
    suggestionsLoading.innerHTML = `
      <div class="spinner" aria-hidden="true"></div>
      <p>正在分析...</p>
    `;
  }

  function showSuggestionsError(msg) {
    suggestionsLoading.classList.add('hidden');
    suggestionsResults.classList.add('hidden');
    suggestionsError.classList.remove('hidden');
    suggestionsError.innerHTML = `
      <p>${escapeHtml(msg)}</p>
      <button class="btn btn--outline btn--retry" id="suggestions-retry-btn">↻ 重试</button>
    `;
    $('#suggestions-retry-btn').addEventListener('click', () => generateSuggestion());
  }

  function renderSuggestionResult(content) {
    suggestionsLoading.classList.add('hidden');
    suggestionsError.classList.add('hidden');
    suggestionsResults.classList.remove('hidden');

    const sections = [
      { label: '📋 诚实判断', key: 'judgment' },
      { label: '🎯 重点建议', key: 'focus' },
      { label: '📖 阅读顺序', key: 'order' },
      { label: '🔑 核心概念', key: 'concepts' },
    ];

    suggestionsResults.innerHTML = `
      <div class="suggestion-result">
        ${sections.map(s => `
          <div class="suggestion-result__section">
            <span class="suggestion-result__label">${s.label}</span>
            <p class="suggestion-result__text">${escapeHtml(content[s.key] || '')}</p>
          </div>
        `).join('')}
      </div>
    `;
  }

  async function generateSuggestion() {
    const goal = suggestionInput.value.trim();
    if (!goal) {
      showToast('请先输入阅读目的或想解决的问题', 'info');
      return;
    }

    showSuggestionsLoading();

    try {
      const result = await generateSuggestion(state.book.id, goal);

      if (result.success) {
        store.setState({
          suggestions: {
            ...state.suggestions,
            [hashString(goal)]: { status: 'success', content: result.data },
          },
        });
        renderSuggestionResult(result.data);
        syncMobileAIContent();
      } else {
        throw result.error;
      }
    } catch (err) {
      const msg = err?.message || '建议生成失败，请稍后重试';
      store.setState({
        suggestions: {
          ...state.suggestions,
          [hashString(goal)]: { status: 'error' },
        },
      });
      showSuggestionsError(msg);
    }
  }

  // ════════════════════════════════════════════════════════════
  // 面板折叠/展开
  // ════════════════════════════════════════════════════════════

  tocToggleBtn.addEventListener('click', () => {
    const bp = getBreakpoint();
    const tocOpen = tocSidebar.classList.contains('open') || !tocSidebar.classList.contains('collapsed');

    if (bp === 'mobile') {
      // 移动端：抽屉模式
      toggleMobileToc();
    } else if (bp === 'tablet') {
      // 平板：覆盖层模式
      tocSidebar.classList.toggle('open');
      updateOverlay();
    } else {
      // 桌面：折叠模式
      const collapsed = !tocSidebar.classList.contains('collapsed');
      tocSidebar.classList.toggle('collapsed', collapsed);
      store.setState({ ui: { tocOpen: !collapsed } });
    }
  });

  aiToggleBtn.addEventListener('click', () => {
    const bp = getBreakpoint();

    if (bp === 'mobile') {
      toggleMobileAI();
    } else {
      const collapsed = !aiPanel.classList.contains('collapsed');
      aiPanel.classList.toggle('collapsed', collapsed);
      aiToggleBtn.classList.toggle('active', collapsed);
      store.setState({ ui: { aiPanelOpen: !collapsed } });
    }
  });

  function toggleMobileToc() {
    const isOpen = tocSidebar.classList.contains('open');
    if (isOpen) {
      tocSidebar.classList.remove('open');
      overlayBackdrop.classList.add('hidden');
    } else {
      tocSidebar.classList.add('open');
      overlayBackdrop.classList.remove('hidden');
    }
  }

  function toggleMobileAI() {
    const isOpen = mobileAiDrawer.classList.contains('open');
    if (isOpen) {
      mobileAiDrawer.classList.remove('open');
      overlayBackdrop.classList.add('hidden');
    } else {
      syncMobileAIContent();
      mobileAiDrawer.classList.add('open');
      overlayBackdrop.classList.remove('hidden');
    }
  }

  mobileAiClose.addEventListener('click', () => {
    mobileAiDrawer.classList.remove('open');
    overlayBackdrop.classList.add('hidden');
  });

  // 遮罩层点击关闭
  overlayBackdrop.addEventListener('click', () => {
    tocSidebar.classList.remove('open');
    mobileAiDrawer.classList.remove('open');
    overlayBackdrop.classList.add('hidden');
  });

  function updateOverlay() {
    const hasOpen = tocSidebar.classList.contains('open') || mobileAiDrawer.classList.contains('open');
    overlayBackdrop.classList.toggle('hidden', !hasOpen);
  }

  function syncMobileAIContent() {
    // 把 AI 面板当前激活的内容复制到移动端抽屉
    const activePanel = $('.ai-panel__tab-content.active');
    if (activePanel) {
      mobileAiContent.innerHTML = activePanel.innerHTML;
      // 重新绑定移动端事件
      rebindMobileAIEvents();
    }
  }

  function rebindMobileAIEvents() {
    // 导读生成按钮
    const mobileGuideBtn = $('#guide-generate-btn', mobileAiContent);
    if (mobileGuideBtn) {
      mobileGuideBtn.addEventListener('click', () => generateGuideForChapter());
    }

    // 问题生成按钮
    const mobileQuestionsBtn = $('#questions-generate-btn', mobileAiContent);
    if (mobileQuestionsBtn) {
      mobileQuestionsBtn.addEventListener('click', () => generateQuestionsForChapter());
    }

    // 建议提交按钮
    const mobileSuggestBtn = $('#suggestions-submit-btn', mobileAiContent);
    const mobileSuggestInput = $('#suggestion-input', mobileAiContent);
    if (mobileSuggestBtn && mobileSuggestInput) {
      mobileSuggestInput.addEventListener('input', () => {
        mobileSuggestBtn.disabled = mobileSuggestInput.value.trim().length === 0;
      });
      mobileSuggestBtn.addEventListener('click', () => generateSuggestion());
    }

    // 重试按钮
    $$('.btn--retry', mobileAiContent).forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.id === 'guide-retry-btn') generateGuideForChapter();
        if (btn.id === 'questions-retry-btn') generateQuestionsForChapter();
        if (btn.id === 'suggestions-retry-btn') generateSuggestion();
      });
    });
  }

  // ════════════════════════════════════════════════════════════
  // UI 状态更新
  // ════════════════════════════════════════════════════════════

  function updateUIState(ui) {
    if (ui.tocOpen !== undefined) {
      tocSidebar.classList.toggle('collapsed', !ui.tocOpen);
    }
    if (ui.aiPanelOpen !== undefined) {
      aiPanel.classList.toggle('collapsed', !ui.aiPanelOpen);
      aiToggleBtn.classList.toggle('active', !ui.aiPanelOpen);
    }
  }

  // ════════════════════════════════════════════════════════════
  // 响应式断点监听
  // ════════════════════════════════════════════════════════════

  function handleBreakpointChange() {
    const bp = getBreakpoint();
    store.setState({ ui: { breakpoint: bp } });

    // 重置所有覆盖层状态
    tocSidebar.classList.remove('open');
    mobileAiDrawer.classList.remove('open');
    overlayBackdrop.classList.add('hidden');

    if (bp === 'desktop') {
      tocSidebar.classList.remove('collapsed');
      aiPanel.classList.remove('collapsed');
      aiToggleBtn.classList.remove('active');
      store.setState({ ui: { tocOpen: true, aiPanelOpen: true } });
    } else if (bp === 'tablet') {
      tocSidebar.classList.add('collapsed');
      aiPanel.classList.remove('collapsed');
      aiToggleBtn.classList.remove('active');
      store.setState({ ui: { tocOpen: false, aiPanelOpen: true } });
    }
    // mobile 保持默认
  }

  const debouncedBreakpoint = debounce(handleBreakpointChange, 200);
  window.addEventListener('resize', debouncedBreakpoint);

  // 初始断点检测
  handleBreakpointChange();

  // ════════════════════════════════════════════════════════════
  // Toast 通知
  // ════════════════════════════════════════════════════════════

  const toastContainer = $('#toast-container');

  function showToast(message, type = 'info', duration = 4000) {
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
      <span>${escapeHtml(message)}</span>
      <button class="toast__close" aria-label="关闭">✕</button>
    `;

    toast.querySelector('.toast__close').addEventListener('click', () => {
      toast.remove();
    });

    toastContainer.appendChild(toast);

    if (duration > 0) {
      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.2s ease';
        setTimeout(() => toast.remove(), 200);
      }, duration);
    }
  }

  // ════════════════════════════════════════════════════════════
  // 工具函数
  // ════════════════════════════════════════════════════════════

  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return 's_' + Math.abs(hash).toString(36);
  }

  // ════════════════════════════════════════════════════════════
  // 返回公开 API
  // ════════════════════════════════════════════════════════════

  return {
    loadBook,
    selectChapter,
    showToast,
  };
}
