/* ========================================
   番茄钟 - 计时引擎
   基于 Date.now() 的防漂移计时器
   ======================================== */

class PomodoroTimer {
  /**
   * @param {function(number): void} onTick - 每秒回调，参数为剩余秒数
   * @param {function(): void} onComplete - 计时完成的回调
   */
  constructor(onTick, onComplete) {
    this.endTime = null;        // 计时结束的 Date.now() 时间戳
    this.intervalId = null;     // setInterval ID
    this.onTick = onTick;
    this.onComplete = onComplete;
    this.lastSecond = -1;       // 上一次回调的秒数，避免重复触发 onTick
  }

  /**
   * 开始计时
   * @param {number} durationSeconds - 计时时长 (秒)
   */
  start(durationSeconds) {
    this.reset();
    this.endTime = Date.now() + durationSeconds * 1000;
    this.lastSecond = durationSeconds;
    this._run();
  }

  /**
   * 暂停计时
   * @returns {number} 剩余秒数
   */
  pause() {
    clearInterval(this.intervalId);
    this.intervalId = null;
    const remainingMs = Math.max(0, this.endTime - Date.now());
    return Math.ceil(remainingMs / 1000);
  }

  /**
   * 恢复计时
   * @param {number} remainingSeconds - 剩余秒数
   */
  resume(remainingSeconds) {
    this.endTime = Date.now() + remainingSeconds * 1000;
    this.lastSecond = remainingSeconds;
    this._run();
  }

  /**
   * 完全停止并重置
   */
  reset() {
    clearInterval(this.intervalId);
    this.intervalId = null;
    this.endTime = null;
    this.lastSecond = -1;
  }

  /**
   * 获取当前剩余秒数 (不修改计时器状态)
   * @returns {number}
   */
  getRemainingSeconds() {
    if (!this.endTime) return 0;
    const remainingMs = Math.max(0, this.endTime - Date.now());
    return Math.ceil(remainingMs / 1000);
  }

  /**
   * 计时器是否正在运行
   * @returns {boolean}
   */
  isRunning() {
    return this.intervalId !== null;
  }

  // ---- 内部方法 ----

  _run() {
    if (this.intervalId) return; // 已经在运行

    this.intervalId = setInterval(() => {
      const remainingMs = Math.max(0, this.endTime - Date.now());
      const remainingSec = Math.ceil(remainingMs / 1000);

      // 避免同一秒内多次回调
      if (remainingSec !== this.lastSecond) {
        this.lastSecond = remainingSec;
        this.onTick(remainingSec);
      }

      if (remainingSec <= 0) {
        clearInterval(this.intervalId);
        this.intervalId = null;
        this.lastSecond = -1;
        this.onComplete();
      }
    }, 200); // 200ms 刷新，保证精度和流畅度
  }
}
