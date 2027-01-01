# 日德兰海战交互补丁独立复测

本机 Chrome，npm Playwright，1440 × 900，启用 GPU、ANGLE D3D11 并忽略 GPU 屏蔽列表。访问 http://127.0.0.1:1918/?inspect=1&enhanced=1 。用 window.jutland 定位时点、获取标签坐标与航向，鼠标和键盘实际操作。仅复测本轮补丁，不评全项目。

**结论**　核心交互通过，发现一处低严重度提示冲突。最终成功复测未记录页面异常或控制台错误。

## 低严重度 · 连续操作时中央提示短暂过期

在导演模式按 0，立即打开倍速菜单改选 2×。底部已经显示 2×，中央仍短暂显示「导览节奏 · 1×」。继续迅速开启沉没慢放，旧提示仍在淡出。实际速度与底部读数正确。建议在菜单换档时清除或更新前一条倍率提示。见 [手动 2×](../output/playwright/motion-recheck/manual.jpg) 和 [开启慢放](../output/playwright/motion-recheck/slow.jpg)。

## 已验收

- 暂停时围绕狮号拖动，按 =、−、0，导览节奏依次为 1.25×、1×、1×，保持暂停、导演、同一舰艇。播放中调速也保持导演视角。
- 不倦号 57720 秒，关闭慢放时按钮为 2×，开启后显示慢放 0.5×，悬停说明标明结束后恢复 2×。分别在 57716.6、57717、57734.9、57735 秒定位，读数依次为 2×、0.5×、0.5×、2×。从两个边界前分别实播跨过边界，实际速率吻合。期间加档显示「慢放 0.5× · 结束后 5×」，降回 2× 后按预期恢复。见 [进入](../output/playwright/motion-recheck/cross-in.jpg)、[改档](../output/playwright/motion-recheck/speed-change.jpg)、[恢复](../output/playwright/motion-recheck/cross-out.jpg)。未对照旧版逐帧测量其他命中镜头。
- 57720 秒左击 [法兰克福号标签](../output/playwright/motion-recheck/labels.jpg) 中心 (167,451)，当时两舰相距约 15.62 千米。[飞行中](../output/playwright/motion-recheck/flight.jpg) 已锁定该舰，[落定后](../output/playwright/motion-recheck/follow.jpg) 为单舰跟随，全程无资料弹窗。右击新位置标签后 [资料页](../output/playwright/motion-recheck/info.jpg) 正确打开。
- 狮号在 60182、60190、60198 秒航向从 279.36° 经 286.70° 转至 292.00°，右转时分别向左舷外倾 4.31°、4.36°、3.82°。60190 秒含海浪总横倾为 −4.39°，回跳数值一致。[跟随镜头](../output/playwright/motion-recheck/turn0.jpg) 偏侧面，横倾较含蓄。这里只确认方向和可复现性。

[复测脚本](../output/playwright/motion-recheck/check.cjs) · [状态记录](../output/playwright/motion-recheck/states.json)。暂停时 rate 是上一播放帧的值，暂停读数按按钮及提示核验。

## 两次采样说明

第一轮完成调速、飞近和档案操作后，测试脚本尝试在页面内额外动态导入 /src/sim/heel.mjs 来定位转弯时段。1918 端口没有提供该源码路径，测试脚本触发 HTTP 404 和 Failed to fetch dynamically imported module，故该轮未完成外倾采样。此请求由复测脚本主动发起，正常页面操作没有请求该路径。

第二轮改用页面已加载的模拟器按 6 秒间隔寻找右转样本，重新跑完全部操作。上面的截图、脚本和 states.json 均为第二轮，首轮同名临时结果已被覆盖。后续若有修复复测，应另存以便比较。
