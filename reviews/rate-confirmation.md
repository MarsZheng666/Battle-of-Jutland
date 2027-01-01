# 倍速快捷键独立复测

通过。本机无头 Chrome，1366×768，Playwright，入口 `/?inspect=1&t=57720`。全程保持「电影导演」，按键没有自行解除暂停。

1. 在 16:02:00 连按三次 `0`，立即从菜单选 [2×](../output/playwright/rate-confirmation/01-menu.jpg)。按钮显示 2×，旧导览提示清除。
2. 开启[手动倍率下慢放沉没过程](../output/playwright/rate-confirmation/02-slow.jpg)，按钮显示 0.5×，悬停文字注明结束后恢复 2×。按 [＋](../output/playwright/rate-confirmation/03-plus.jpg) 后提示「慢放 0.5× · 结束后 5×」。另一次[播放复核](../output/playwright/rate-confirmation/03b-running.jpg)确认实际速率为 0.5×。
3. 按 [→ 跳至 16:02:15](../output/playwright/rate-confirmation/04-skip.jpg)，按钮改为 5×，慢放提示消失。[继续播放](../output/playwright/rate-confirmation/05-play.jpg)后实测速率为 5×。

本范围内未发现倍率提示冲突或退出导演视角的问题。
