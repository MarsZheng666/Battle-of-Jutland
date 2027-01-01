# 导演视角与快捷键补丁独立复核

**结论：本次交互要求通过。** 仅复核导演绕舰、自动切舰和键盘接管。未对全项目评分。

2027-01-01，Windows，项目 Playwright 驱动无头 Chrome 159.0.8154.113，1600 × 900。启动参数为 `--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist`。打开[切舰前半秒](http://127.0.0.1:1918/?inspect=1&t=57119.5&speed=1)，使用浏览器鼠标键盘事件操作，只读取 window.jutland 核对镜头和时间。项目根目录运行 `node output/playwright/controls/check.mjs` 可复测，见[脚本](../output/playwright/controls/check.mjs)与[状态记录](../output/playwright/controls/log.json)。

| 复现操作 | 实测结果 |
|---|---|
| 15:51:59.5 暂停，左键从 (830,425) 拖至 (1090,480)，再滚轮向上 | [原镜头](../output/playwright/controls/01-before.jpg)变为[狮号舰艏俯视](../output/playwright/controls/02-drag.jpg)，相机距舰中心保持 437.43 米。滚轮后缩至 372.45 米，界面始终显示「电影导演」。 |
| 松手后空格播放，再重新载入并按住鼠标跨越相同时点 | [松手](../output/playwright/controls/04-cut.jpg)和[持续按住](../output/playwright/controls/cut-while-held.jpg)均在 15:52:00 切至德弗林格号。旧舰手动角度清除，继续拖动以新舰为中心。 |
| 再次拖动并暂停 5.1 秒，再以 1× 播放 | 暂停期间手动取景保留，播放约 4.8 秒后恢复原导演取景，模式始终为导演。 |
| 从导演模式依次单按 A、S、D、W，每次按 R 复位 | 四键均直接进入[自由观察](../output/playwright/controls/free-d.jpg)。按住 W 可持续移动，按 R 后重复的 W 键事件不会夺回控制。纯净观赏时 A 和 R 也有效。 |
| 点击「重置取景」「恢复导演」，打开观看设置中的操作说明 | 两个按钮均生效，悬停提示及无障碍快捷键均为 R。[观展指南](../output/playwright/controls/guide-d.jpg)与实际操作一致，指南打开时按 D 不误切。 |

本轮未复现补丁相关缺陷。控制台警告、错误、未捕获页面异常和 HTTP 400 以上响应均为零。建议保留按住鼠标跨切舰和按住移动键时按 R 两项回归测试。仅覆盖上述桌面浏览器与切舰时点，未测其他浏览器或触屏。
