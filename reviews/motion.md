# 日德兰海战交互补丁独立复核

仅检查外倾、命中慢放、倍速和远舰交互。四项抽查通过，有一项轻微提示问题。未对整站评分。

使用项目 Playwright 驱动无头 Chrome，1600 × 900，D3D11 / RTX 4070 Laptop。在[巴勒姆号转向点](http://127.0.0.1:1918/?inspect=1&enhanced=1&t=60976&view=follow&ship=barham)加载后，使用鼠标、键盘和界面按钮交互。通过 window.jutland 选取历史时点、读取屏幕标签和复核状态。

| 抽查 | 实测结果及证据 |
|---|---|
| 转弯外倾 | 16:56:01 至 16:56:31，航向由 252.77° 顺时针增至 276.92°。16:56:16 右转外倾分量 −3.97°，叠加海浪后模型横摇 −3.85°，回跳时一致。右键拖动至[舰艏正面](../output/playwright/motion/bow.jpg)，左舷明显低于右舷，拖动未打开档案。|
| 远舰标签 | 初始视角在 (582,322) [悬停冠军号](../output/playwright/motion/hover.jpg)。右击打开[冠军号档案](../output/playwright/motion/archive.jpg)，未切换巴勒姆号。Esc 后左击同一点，镜头从约 7.54 千米经[途中](../output/playwright/motion/flight.jpg)约 3.12 千米[抵近](../output/playwright/motion/arrived.jpg)约 185 米，进入冠军号跟随，未弹档案。暂停时飞行动画仍连续。|
| 倍速 | 不倦号爆炸镜头播放中依次按 +、−、−、0，导览节奏依次为 1.25、1、0.75、1 倍，保持导演模式、原镜头和播放状态。暂停后在[倍速菜单](../output/playwright/motion/speed-popup.jpg)按 = 再点 2×，仍为导演模式。小键盘 +、−、0 依次切到 5×、2×、导览。暂停后拖动镜头再调速，角度和历史时点保持不变。|
| 慢放 | [不倦号首爆](../output/playwright/motion/impact.jpg)默认导览实测 0.769×。按当前导览时间参数，4 秒历史过程用时 5.2 秒，原始参数 6.5 秒，缩短 20%。手动沉没慢放实测 0.5×。[23:33 Elbing镜头](../output/playwright/motion/hit-sample.jpg)实测 1.09375×。未运行旧版做并排对照。|

## 轻微问题与建议

选择手动 2×，开启“手动倍率下慢放沉没过程”，播放至 16:02:00。[底栏仍显示 2×](../output/playwright/motion/manual.jpg)，而实际速率为 0.5×。选定值正确，但用户可能误以为调速无效。建议在慢放生效期间补充“慢放 0.5×”短提示，退出后自动隐藏。

主流程未捕获页面异常、控制台错误或警告。复测入口为 [check.mjs](../output/playwright/motion/check.mjs) 和 [detail.mjs](../output/playwright/motion/detail.mjs)，对应[主流程记录](../output/playwright/motion/observations.json)与[补充记录](../output/playwright/motion/detail.json)。本次没有覆盖触屏、其他浏览器或全部舰艇。
