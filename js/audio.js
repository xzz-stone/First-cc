/* ========================================
   番茄钟 - 音频与通知模块
   Web Audio API 合成提示音 + Notification API
   ======================================== */

class AudioNotifier {
  constructor() {
    this.ctx = null;          // AudioContext (延迟创建)
    this.notificationGranted = false;
    this.titleFlashId = null; // 标题闪烁 interval ID
    this.originalTitle = document.title;
  }

  /**
   * 确保 AudioContext 已创建并激活 (需要在用户手势后调用)
   */
  ensureContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * 请求通知权限
   */
  async requestNotificationPermission() {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      this.notificationGranted = true;
      return;
    }
    if (Notification.permission === 'denied') return;

    const result = await Notification.requestPermission();
    this.notificationGranted = result === 'granted';
  }

  /**
   * 播放工作完成的提示音 (上升双音)
   */
  playWorkComplete() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    this._playTone(523.25, now, 0.2);        // C5, 200ms
    this._playTone(659.25, now + 0.22, 0.3); // E5, 300ms
  }

  /**
   * 播放休息完成的提示音 (三音)
   */
  playBreakComplete() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    this._playTone(659.25, now, 0.15);        // E5
    this._playTone(523.25, now + 0.17, 0.15); // C5
    this._playTone(392.00, now + 0.34, 0.3);  // G4
  }

  /**
   * 播放按钮点击音效
   */
  playClick() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    this._playTone(800, now, 0.05, 'sine', 0.3);
  }

  /**
   * 合成一个音调
   * @param {number} freq - 频率 Hz
   * @param {number} startTime - AudioContext 时间
   * @param {number} duration - 持续时间 秒
   * @param {string} type - 波形: sine, triangle, square, sawtooth
   * @param {number} volume - 音量 0-1
   */
  _playTone(freq, startTime, duration, type = 'triangle', volume = 0.4) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    // ADSR 包络：快速淡入，保持，快速淡出
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);  // attack
    gain.gain.setValueAtTime(volume, startTime + duration * 0.7);  // sustain
    gain.gain.linearRampToValueAtTime(0, startTime + duration);    // release

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  /**
   * 发送桌面通知
   * @param {string} title
   * @param {string} body
   */
  sendNotification(title, body) {
    if (!this.notificationGranted || !('Notification' in window)) return;

    try {
      new Notification(title, {
        body: body,
        icon: '🍅',
        requireInteraction: true,
        silent: true, // 我们自己播放音频
      });
    } catch (e) {
      // 静默失败
    }
  }

  /**
   * 通知工作完成
   */
  notifyWorkComplete() {
    this.playWorkComplete();
    this.sendNotification(
      '🍅 番茄钟完成！',
      '专注时间结束，休息一下吧~'
    );
    this._flashTitle('✅ 休息时间！');
  }

  /**
   * 通知休息完成
   */
  notifyBreakComplete() {
    this.playBreakComplete();
    this.sendNotification(
      '⏰ 休息结束！',
      '准备开始新的番茄~'
    );
    this._flashTitle('🔔 开始工作！');
  }

  /**
   * 标签页标题闪烁 (提醒用户)
   * @param {string} flashText - 闪烁时显示的文本
   */
  _flashTitle(flashText) {
    // 清除之前的闪烁
    if (this.titleFlashId) {
      clearInterval(this.titleFlashId);
    }

    // 如果页面可见，不需要闪烁
    if (!document.hidden) return;

    let showFlash = true;
    this.titleFlashId = setInterval(() => {
      document.title = showFlash ? flashText : this.originalTitle;
      showFlash = !showFlash;
    }, 800);

    // 用户返回页面时恢复标题
    const onVisible = () => {
      if (this.titleFlashId) {
        clearInterval(this.titleFlashId);
        this.titleFlashId = null;
      }
      document.title = this.originalTitle;
      document.removeEventListener('visibilitychange', onVisible);
    };
    document.addEventListener('visibilitychange', onVisible);

    // 30秒后自动停止闪烁
    setTimeout(() => {
      if (this.titleFlashId) {
        clearInterval(this.titleFlashId);
        this.titleFlashId = null;
        document.title = this.originalTitle;
        document.removeEventListener('visibilitychange', onVisible);
      }
    }, 30000);
  }

  /**
   * 停止所有音频和闪烁
   */
  cleanup() {
    if (this.titleFlashId) {
      clearInterval(this.titleFlashId);
      this.titleFlashId = null;
      document.title = this.originalTitle;
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
