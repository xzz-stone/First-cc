/* ========================================
   番茄钟 - UI 更新模块
   时钟格式化、进度环、模式标签、会话点、按钮状态
   ======================================== */

class PomodoroUI {
  constructor() {
    // DOM 元素引用
    this.el = {
      body: document.body,
      timerCard: document.getElementById('timerCard'),
      timerDigits: document.getElementById('timerDigits'),
      progressRing: document.getElementById('progressRing'),
      modeBadge: document.getElementById('modeBadge'),
      modeText: document.getElementById('modeText'),
      btnStart: document.getElementById('btnStart'),
      btnStartText: document.getElementById('btnStartText'),
      btnReset: document.getElementById('btnReset'),
      sessionDots: document.getElementById('sessionDots'),
      sessionLabel: document.getElementById('sessionLabel'),
      completedCount: document.getElementById('completedCount'),
    };

    // 绑定进度环的初始值
    this.el.progressRing.style.strokeDasharray = RING_CIRCUMFERENCE;
    this.el.progressRing.style.strokeDashoffset = '0';
  }

  /**
   * 根据状态快照更新整个 UI
   * @param {object} state - 状态快照
   */
  update(state) {
    this._updateBodyClass(state.mode);
    this._updateTimerDisplay(state.remainingSeconds, state.mode);
    this._updateProgressRing(state.remainingSeconds, state.totalSeconds);
    this._updateModeBadge(state.mode);
    this._updateButtons(state.mode);
    this._updateSessionDots(state.sessionsInCurrentCycle, state.mode);
    this._updateCompletedCount(state.completedSessions);
    this._updateCardAnimation(state.mode);
  }

  /* ----- Body 模式类 ----- */
  _updateBodyClass(mode) {
    const body = this.el.body;
    body.classList.remove('mode-working', 'mode-short-break', 'mode-long-break', 'mode-paused');
    if (mode === MODE.WORKING) {
      body.classList.add('mode-working');
    } else if (mode === MODE.SHORT_BREAK) {
      body.classList.add('mode-short-break');
    } else if (mode === MODE.LONG_BREAK) {
      body.classList.add('mode-long-break');
    } else if (mode === MODE.PAUSED) {
      body.classList.add('mode-paused');
      this.el.timerCard.classList.add('timer-card--paused');
      return;
    }
    this.el.timerCard.classList.remove('timer-card--paused');
  }

  /* ----- 时钟显示 ----- */
  _updateTimerDisplay(remainingSeconds, mode) {
    if (mode === MODE.IDLE) {
      // 空闲时显示默认工作时间
      this.el.timerDigits.textContent = this._formatTime(WORK_DURATION);
    } else {
      this.el.timerDigits.textContent = this._formatTime(remainingSeconds);
    }
  }

  /**
   * 格式化时间为 MM:SS
   * @param {number} totalSeconds
   * @returns {string}
   */
  _formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  /* ----- 进度环 ----- */
  _updateProgressRing(remainingSeconds, totalSeconds) {
    const progress = totalSeconds > 0
      ? (totalSeconds - remainingSeconds) / totalSeconds
      : 0;
    const offset = RING_CIRCUMFERENCE * progress;
    this.el.progressRing.style.strokeDashoffset = String(offset);
  }

  /* ----- 模式标签 ----- */
  _updateModeBadge(mode) {
    this.el.modeText.textContent = MODE_LABEL[mode] || '准备开始';
  }

  /* ----- 控制按钮 ----- */
  _updateButtons(mode) {
    const startBtn = this.el.btnStart;
    const startText = this.el.btnStartText;
    const resetBtn = this.el.btnReset;

    // 开始/暂停按钮
    const playIcon = '<svg class="btn__icon" viewBox="0 0 24 24" width="20" height="20"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
    const pauseIcon = '<svg class="btn__icon" viewBox="0 0 24 24" width="20" height="20"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" fill="currentColor"/></svg>';

    if (mode === MODE.IDLE) {
      startBtn.innerHTML = playIcon;
      startBtn.insertAdjacentHTML('beforeend', '<span>开始</span>');
      startBtn.classList.remove('btn--hidden');
      resetBtn.classList.add('btn--hidden');
    } else if (mode === MODE.PAUSED) {
      // 暂停中：显示播放图标
      startBtn.innerHTML = playIcon + '<span>继续</span>';
      startBtn.classList.remove('btn--hidden');
      resetBtn.classList.remove('btn--hidden');
    } else {
      // 工作中或休息中：显示暂停图标
      startBtn.innerHTML = pauseIcon + '<span>暂停</span>';
      startBtn.classList.remove('btn--hidden');
      resetBtn.classList.remove('btn--hidden');
    }
  }

  /* ----- 会话进度点 ----- */
  _updateSessionDots(sessionsInCycle, mode) {
    const dots = this.el.sessionDots.querySelectorAll('.session-dot');
    dots.forEach((dot) => {
      const idx = parseInt(dot.dataset.index, 10);
      if (idx < sessionsInCycle) {
        dot.classList.add('session-dot--filled');
      } else {
        dot.classList.remove('session-dot--filled');
      }
    });

    // 会话标签
    if (mode === MODE.LONG_BREAK) {
      this.el.sessionLabel.textContent = '下一周期';
    } else if (mode === MODE.IDLE) {
      this.el.sessionLabel.textContent = `第 ${sessionsInCycle + 1} 轮`;
    } else {
      this.el.sessionLabel.textContent = `第 ${sessionsInCycle + 1} 轮`;
    }
  }

  /* ----- 完成计数 ----- */
  _updateCompletedCount(count) {
    this.el.completedCount.innerHTML = `今日完成: <strong>${count}</strong> 个番茄`;
  }

  /* ----- 卡片动画 ----- */
  _updateCardAnimation(mode) {
    if (mode === MODE.PAUSED) {
      this.el.timerCard.classList.add('timer-card--paused');
    } else {
      this.el.timerCard.classList.remove('timer-card--paused');
    }
  }
}
