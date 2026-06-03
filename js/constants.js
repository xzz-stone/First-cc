/* ========================================
   番茄钟 - 常量定义
   ======================================== */

// 时长 (秒)
const WORK_DURATION = 25 * 60;           // 25分钟工作
const SHORT_BREAK_DURATION = 5 * 60;     // 5分钟短休
const LONG_BREAK_DURATION = 15 * 60;     // 15分钟长休

// 长休前需要完成的番茄数
const SESSIONS_BEFORE_LONG_BREAK = 4;

// 模式枚举
const MODE = {
  IDLE: 'idle',
  WORKING: 'working',
  SHORT_BREAK: 'shortBreak',
  LONG_BREAK: 'longBreak',
  PAUSED: 'paused',
};

// 模式对应的时长
const MODE_DURATION = {
  [MODE.WORKING]: WORK_DURATION,
  [MODE.SHORT_BREAK]: SHORT_BREAK_DURATION,
  [MODE.LONG_BREAK]: LONG_BREAK_DURATION,
};

// 模式对应的显示名称
const MODE_LABEL = {
  [MODE.IDLE]: '准备开始',
  [MODE.WORKING]: '专注',
  [MODE.SHORT_BREAK]: '短休',
  [MODE.LONG_BREAK]: '长休',
  [MODE.PAUSED]: '暂停',
};

// localStorage 键名
const STORAGE_KEY = 'pomodoro-state';

// 进度环总周长 (2 * PI * 90)
const RING_CIRCUMFERENCE = 2 * Math.PI * 90;
