/* ========================================
   番茄钟 - 应用入口
   事件绑定、初始化、状态恢复
   ======================================== */

(function () {
  'use strict';

  // ---- 初始化各模块 ----
  const state = new PomodoroState();
  const ui = new PomodoroUI();
  const notifier = new AudioNotifier();
  const timer = new PomodoroTimer(
    // onTick: 每秒回调
    (remainingSeconds) => {
      state.updateRemaining(remainingSeconds);
      ui.update(state.getSnapshot());
    },
    // onComplete: 计时完成回调
    () => {
      state.onTimerComplete();
      const snapshot = state.getSnapshot();
      ui.update(snapshot);

      // 根据完成后的模式判断是工作完成还是休息完成
      if (snapshot.mode === MODE.SHORT_BREAK || snapshot.mode === MODE.LONG_BREAK) {
        // 刚完成的是工作，现在进入了休息模式
        notifier.notifyWorkComplete();
      } else if (snapshot.mode === MODE.WORKING) {
        // 刚完成的是休息，现在进入了工作模式
        notifier.notifyBreakComplete();
      }

      // 新阶段自动开始计时
      _startTimerForCurrentMode();
    }
  );

  // ---- 辅助函数 ----

  /** 根据当前状态启动计时器 */
  function _startTimerForCurrentMode() {
    const snap = state.getSnapshot();
    if (snap.mode === MODE.WORKING) {
      timer.start(WORK_DURATION);
    } else if (snap.mode === MODE.SHORT_BREAK) {
      timer.start(SHORT_BREAK_DURATION);
    } else if (snap.mode === MODE.LONG_BREAK) {
      timer.start(LONG_BREAK_DURATION);
    }
  }

  // ---- 事件处理 ----

  /** 开始/暂停按钮 */
  function handleStartPause() {
    // 首次交互时初始化音频上下文
    notifier.ensureContext();
    notifier.requestNotificationPermission();

    const snap = state.getSnapshot();

    if (snap.mode === MODE.IDLE) {
      // 空闲 → 开始工作
      state.startWork();
      ui.update(state.getSnapshot());
      timer.start(WORK_DURATION);

    } else if (snap.mode === MODE.PAUSED) {
      // 暂停 → 恢复
      state.resume();
      ui.update(state.getSnapshot());
      timer.resume(snap.remainingSeconds);

    } else {
      // 工作中/休息中 → 暂停
      const remaining = timer.pause();
      state.remainingSeconds = remaining;
      state.pause();
      ui.update(state.getSnapshot());
    }
  }

  /** 重置按钮 */
  function handleReset() {
    timer.reset();
    state.reset();
    ui.update(state.getSnapshot());
    notifier.cleanup();
  }

  /** 键盘快捷键 */
  function handleKeydown(e) {
    // 空格键：开始/暂停
    if (e.code === 'Space') {
      e.preventDefault();
      handleStartPause();
    }
    // R 键：重置
    if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      handleReset();
    }
  }

  // ---- 初始化流程 ----

  function init() {
    // 1. 尝试恢复之前的状态
    const restored = state.restore();

    // 2. 注册状态变化监听 (持久化)
    state.onChange((snapshot) => {
      // 状态保存已在 state._notify 中处理
      // 这里不需要额外操作
    });

    // 3. 首次渲染 UI
    const snapshot = state.getSnapshot();
    ui.update(snapshot);

    // 4. 如果恢复了运行中的状态，自动继续计时
    if (restored && snapshot.mode !== MODE.IDLE && snapshot.mode !== MODE.PAUSED) {
      if (snapshot.remainingSeconds > 0) {
        timer.resume(snapshot.remainingSeconds);
      } else {
        // 计时已过期，触发完成
        state.onTimerComplete();
        const newSnapshot = state.getSnapshot();
        ui.update(newSnapshot);
        _startTimerForCurrentMode();
      }
    }

    // 5. 绑定事件
    ui.el.btnStart.addEventListener('click', handleStartPause);
    ui.el.btnReset.addEventListener('click', handleReset);
    document.addEventListener('keydown', handleKeydown);

    // 6. 显示键盘快捷键提示
    console.log('🍅 番茄钟已就绪 | 空格键: 开始/暂停 | R: 重置');
  }

  // 启动应用
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
