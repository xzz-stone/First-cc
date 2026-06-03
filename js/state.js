/* ========================================
   番茄钟 - 状态管理
   状态机 + localStorage 持久化
   ======================================== */

class PomodoroState {
  constructor() {
    this.mode = MODE.IDLE;              // 当前模式
    this.previousMode = null;           // 暂停前的模式
    this.completedSessions = 0;         // 总完成的番茄数 (今日)
    this.sessionsInCurrentCycle = 0;    // 当前周期内完成的番茄数 (0-3)
    this.remainingSeconds = WORK_DURATION;
    this.totalSeconds = WORK_DURATION;
    this.listeners = [];                // 状态变化监听器
  }

  /**
   * 注册状态变化监听器
   * @param {function(object): void} listener
   */
  onChange(listener) {
    this.listeners.push(listener);
  }

  /**
   * 通知所有监听器
   */
  _notify() {
    const snapshot = this.getSnapshot();
    for (const fn of this.listeners) {
      fn(snapshot);
    }
    this._save();
  }

  /**
   * 获取当前状态快照
   */
  getSnapshot() {
    return {
      mode: this.mode,
      previousMode: this.previousMode,
      completedSessions: this.completedSessions,
      sessionsInCurrentCycle: this.sessionsInCurrentCycle,
      remainingSeconds: this.remainingSeconds,
      totalSeconds: this.totalSeconds,
    };
  }

  // ---- 动作 ----

  /** 开始工作计时 */
  startWork() {
    this.mode = MODE.WORKING;
    this.previousMode = null;
    this.totalSeconds = WORK_DURATION;
    this.remainingSeconds = WORK_DURATION;
    this._notify();
  }

  /** 开始短休计时 */
  startShortBreak() {
    this.mode = MODE.SHORT_BREAK;
    this.previousMode = null;
    this.totalSeconds = SHORT_BREAK_DURATION;
    this.remainingSeconds = SHORT_BREAK_DURATION;
    this._notify();
  }

  /** 开始长休计时 */
  startLongBreak() {
    this.mode = MODE.LONG_BREAK;
    this.previousMode = null;
    this.totalSeconds = LONG_BREAK_DURATION;
    this.remainingSeconds = LONG_BREAK_DURATION;
    this._notify();
  }

  /** 计时完成 - 自动切换到下一阶段 */
  onTimerComplete() {
    if (this.mode === MODE.WORKING) {
      // 完成一个番茄
      this.sessionsInCurrentCycle++;
      this.completedSessions++;

      if (this.sessionsInCurrentCycle >= SESSIONS_BEFORE_LONG_BREAK) {
        // 4个番茄完成，进入长休
        this.sessionsInCurrentCycle = 0;
        this.startLongBreak();
      } else {
        // 进入短休
        this.startShortBreak();
      }
    } else if (this.mode === MODE.SHORT_BREAK || this.mode === MODE.LONG_BREAK) {
      // 休息结束，准备下一个番茄
      this.startWork();
    }
  }

  /** 暂停 */
  pause() {
    if (this.mode === MODE.IDLE || this.mode === MODE.PAUSED) return;
    this.previousMode = this.mode;
    this.mode = MODE.PAUSED;
    this._notify();
  }

  /** 恢复 */
  resume() {
    if (this.mode !== MODE.PAUSED || !this.previousMode) return;
    this.mode = this.previousMode;
    this.previousMode = null;
    this.totalSeconds = MODE_DURATION[this.mode];
    this._notify();
  }

  /** 重置到空闲状态 */
  reset() {
    this.mode = MODE.IDLE;
    this.previousMode = null;
    this.remainingSeconds = WORK_DURATION;
    this.totalSeconds = WORK_DURATION;
    this._notify();
  }

  /** 更新剩余秒数 (由计时器回调触发) */
  updateRemaining(seconds) {
    this.remainingSeconds = seconds;
    // 不触发 _notify() 以避免频繁 localStorage 写入
    // 只通知需要更新UI的监听器
    const snapshot = this.getSnapshot();
    for (const fn of this.listeners) {
      fn(snapshot);
    }
  }

  // ---- 持久化 ----

  _save() {
    try {
      const data = {
        mode: this.mode,
        previousMode: this.previousMode,
        completedSessions: this.completedSessions,
        sessionsInCurrentCycle: this.sessionsInCurrentCycle,
        remainingSeconds: this.remainingSeconds,
        totalSeconds: this.totalSeconds,
        savedAt: Date.now(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // localStorage 不可用时静默失败
    }
  }

  /** 从 localStorage 恢复状态 */
  restore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;

      const saved = JSON.parse(raw);

      // 如果保存的状态是运行中的，计算实际剩余时间
      if (
        saved.mode !== MODE.IDLE &&
        saved.mode !== MODE.PAUSED &&
        saved.savedAt
      ) {
        const elapsed = Math.floor((Date.now() - saved.savedAt) / 1000);
        const actualRemaining = Math.max(0, saved.remainingSeconds - elapsed);

        if (actualRemaining <= 0) {
          // 计时已过期，自动触发完成
          this.mode = saved.mode;
          this.completedSessions = saved.completedSessions || 0;
          this.sessionsInCurrentCycle = saved.sessionsInCurrentCycle || 0;
          this.remainingSeconds = 0;
          this.totalSeconds = saved.totalSeconds;
          // 触发完成逻辑
          this.onTimerComplete();
          return true;
        }

        saved.remainingSeconds = actualRemaining;
      }

      this.mode = saved.mode || MODE.IDLE;
      this.previousMode = saved.previousMode || null;
      this.completedSessions = saved.completedSessions || 0;
      this.sessionsInCurrentCycle = saved.sessionsInCurrentCycle || 0;
      this.remainingSeconds = saved.remainingSeconds || WORK_DURATION;
      this.totalSeconds = saved.totalSeconds || WORK_DURATION;

      return true;
    } catch (e) {
      return false;
    }
  }
}
