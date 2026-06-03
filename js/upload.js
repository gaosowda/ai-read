/* ============================================================
   AI 电子书阅读助手 — 上传页控制器
   处理拖拽上传、文件校验、进度条、错误展示
   ============================================================ */

import { $, validateEpubFile } from './utils.js';
import { uploadBook } from './mockApi.js';

/**
 * 初始化上传页
 * @param {object} store - 状态存储器
 * @param {function} onUploadSuccess - 上传成功回调
 */
export function initUploadPage(store, onUploadSuccess) {
  const uploadZone = $('#upload-zone');
  const fileInput = $('#file-input');
  const uploadProgress = $('#upload-progress');
  const progressFill = $('#progress-fill');
  const progressFilename = $('#progress-filename');
  const progressPercent = $('#progress-percent');
  const progressStage = $('#progress-stage');
  const uploadError = $('#upload-error');
  const uploadErrorMsg = $('#upload-error-msg');
  const uploadErrorClose = $('#upload-error-close');
  const retryBtn = $('#upload-retry-btn');

  let currentFile = null;

  // ── 拖拽事件 ──
  uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.add('drag-over');
  });

  uploadZone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.remove('drag-over');
  });

  uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  });

  // ── 点击选择 ──
  uploadZone.addEventListener('click', () => {
    fileInput.click();
  });

  // 键盘支持
  uploadZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
      handleFile(fileInput.files[0]);
    }
  });

  // ── 错误关闭按钮 ──
  uploadErrorClose.addEventListener('click', () => {
    hideError();
    resetUI();
  });

  // ── 重试按钮 ──
  retryBtn.addEventListener('click', () => {
    if (currentFile) {
      hideError();
      startUpload(currentFile);
    }
  });

  // ── 文件处理 ──
  function handleFile(file) {
    // 先清除之前的错误
    hideError();

    // 校验文件
    const validation = validateEpubFile(file);
    if (!validation.valid) {
      const err = validation.errors[0];
      showError(err.message);
      uploadZone.classList.add('has-error');
      store.setState({
        upload: {
          status: 'error',
          progress: 0,
          fileName: file.name,
          errorMessage: err.message,
          errorCode: err.code,
        },
      });
      return;
    }

    uploadZone.classList.remove('has-error');
    currentFile = file;
    startUpload(file);
  }

  // ── 开始上传流程 ──
  async function startUpload(file) {
    // 隐藏上传区，显示进度条
    uploadZone.classList.add('hidden');
    uploadProgress.classList.remove('hidden');
    retryBtn.classList.add('hidden');

    progressFilename.textContent = file.name;

    try {
      // 阶段 1：上传（0% → 33%）
      updateProgress(0, '正在上传...');
      store.setState({ upload: { status: 'uploading', progress: 0, fileName: file.name, errorMessage: null, errorCode: null } });
      await simulateProgress(0, 33, 800);

      // 阶段 2：解析（33% → 66%）
      updateProgress(33, '正在解析...');
      store.setState({ upload: { status: 'parsing', progress: 33 } });
      await simulateProgress(33, 66, 800);

      // 阶段 3：准备（66% → 100%）
      updateProgress(66, '正在准备阅读...');
      store.setState({ upload: { status: 'preparing', progress: 66 } });
      await simulateProgress(66, 100, 600);

      // 调用 Mock API
      const result = await uploadBook(file);

      if (result.success) {
        updateProgress(100, '完成！');
        store.setState({ upload: { status: 'success', progress: 100 } });

        // 短暂延迟后跳转
        setTimeout(() => {
          onUploadSuccess(result.data);
        }, 400);
      } else {
        throw result.error;
      }
    } catch (err) {
      const errorMsg = err?.message || '上传失败，请检查网络';
      updateProgress(0, '');
      uploadProgress.classList.add('hidden');
      uploadZone.classList.remove('hidden');
      showError(errorMsg);
      retryBtn.classList.remove('hidden');
      store.setState({
        upload: {
          status: 'error',
          progress: 0,
          errorMessage: errorMsg,
          errorCode: err?.code || 'UPLOAD_ERROR',
        },
      });
    }
  }

  // ── 更新进度条 ──
  function updateProgress(percent, stage) {
    progressFill.style.width = `${percent}%`;
    progressPercent.textContent = `${Math.round(percent)}%`;
    progressStage.textContent = stage;
  }

  // ── 模拟进度动画 ──
  function simulateProgress(from, to, duration) {
    return new Promise((resolve) => {
      const start = Date.now();
      const step = () => {
        const elapsed = Date.now() - start;
        const progress = Math.min(from + (to - from) * (elapsed / duration), to);
        updateProgress(progress, progressStage.textContent);
        if (elapsed < duration) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      };
      requestAnimationFrame(step);
    });
  }

  // ── 显示/隐藏错误 ──
  function showError(msg) {
    uploadErrorMsg.textContent = msg;
    uploadError.classList.remove('hidden');
  }

  function hideError() {
    uploadError.classList.add('hidden');
    uploadZone.classList.remove('has-error');
  }

  // ── 重置 UI ──
  function resetUI() {
    uploadZone.classList.remove('hidden');
    uploadProgress.classList.add('hidden');
    retryBtn.classList.add('hidden');
    progressFill.style.width = '0%';
    progressPercent.textContent = '0%';
    currentFile = null;
    fileInput.value = '';
    store.setState({
      upload: {
        status: 'idle',
        progress: 0,
        fileName: null,
        errorMessage: null,
        errorCode: null,
      },
    });
  }

  // 返回重置函数供外部调用
  return { resetUI };
}
