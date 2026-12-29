# WeRead-Thief

Windows 桌面阅读壳，用系统窗口打开 [微信读书](https://weread.qq.com/)。

当前已完成正常模式、设置、托盘、老板键、翻页快捷键和沉浸入口。沉浸模式目前只切换状态，还不重绘页面。

## 开发

需要 Windows、Node.js 和 npm。

```bash
npm install
npm start
```

## 使用

- 窗口标题栏和托盘使用同一枚图标：在微信读书原图标上加了小偷面具和夜间阅读标记
- 正常模式使用系统标题栏，页面保持微信读书官方原样
- 托盘右键：设置、切换沉浸、回到主页、退出
- 默认快捷键：`Alt+Q` 老板键，`Down` / `Right` 下一页，`Up` / `Left` 上一页，`Alt+I` 切换沉浸
- 老板键会同时隐藏窗口和托盘图标，再按一次一起恢复

登录态保存在 `%APPDATA%\WeReadThief`。开发期配置写在项目根目录的 `WeReadThief\config.json`。
