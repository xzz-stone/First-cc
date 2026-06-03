# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述
桌面番茄钟软件，纯 HTML/CSS/JS 实现，零依赖，双击 `index.html` 即可在浏览器中使用。

## 运行与测试
- 开发测试：直接在浏览器中打开 `index.html`（`Start-Process index.html`）
- 无构建步骤、无包管理器、无测试框架 — 纯静态文件

## 架构

### 模块依赖链
```
app.js (入口，事件绑定，初始化)
  ├── state.js   (状态机 + localStorage)
  ├── timer.js   (计时引擎，Date.now() 防漂移)
  ├── ui.js      (DOM 更新)
  ├── audio.js   (Web Audio 提示音 + Notification)
  └── constants.js (被以上所有模块使用)
```

### 状态机
```
IDLE → WORKING → SHORT_BREAK → WORKING → ... (×4) → LONG_BREAK → 循环回 WORKING
                                   ↓ 任意状态可暂停
                                PAUSED (记录 previousMode)
```
- 状态转换由 `PomodoroState.onTimerComplete()` 自动驱动
- `PomodoroState.updateRemaining()` 仅更新秒数，不写 localStorage（性能优化）
- `PomodoroState._save()` 在每次状态转换时写入 localStorage，包含 `savedAt` 时间戳

### 计时器设计 (timer.js)
- **不是** 每秒递减计数器，而是记录 `endTime = Date.now() + duration`，每 200ms 通过 `endTime - Date.now()` 计算剩余时间
- 好处：浏览器标签页后台化再切回时，时间依然准确
- `onTick` 仅在秒数变化时触发（`lastSecond` 去重）

### 状态恢复 (state.js → restore)
- 如果保存时计时器正在运行，restore 会计算 `Date.now() - savedAt` 的经过时间
- 如果已过期，自动触发 `onTimerComplete()` 完成状态转换
- 暂停状态则原样恢复，不计算经过时间

### UI 主题切换 (style.css)
- 5 种模式通过 `body` 的 CSS class 切换：`mode-working` / `mode-short-break` / `mode-long-break` / `mode-paused` / 默认空闲
- CSS 自定义属性 (`--bg`, `--accent`, `--ring-bg` 等) 通过 class 级联自动切换，无需 JS 操作颜色

### 音频 (audio.js)
- AudioContext 延迟创建（首次用户点击时），满足浏览器自动播放策略
- 工作完成：C5→E5 升调双音；休息完成：E5→C5→G4 三音
- 标题闪烁仅在 `document.hidden` 时触发，30秒自动停止
