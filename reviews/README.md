# 独立审查

每轮七名审查者均从独立上下文开始，使用同一份[项目要求](../docs/验收要求.md)和同一轮固定网页。原报告保留当时的时间索引、结论和未核查项。另见[修订与复测记录](../docs/制作日志.md)。

| 视角 | [第一轮 68d202b](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.1) | [第二轮 4fa76f4](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.2) | [第三轮 31fb45c](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.3) |
| --- | ---: | ---: | ---: |
| 海军史 | [68](v1/history.md) | [80.5](v2/history.md) | [90](v3/history.md) |
| 舰船建模 | [68](v1/models.md) | [84](v2/models.md) | [88](v3/models.md) |
| 三维图形 | [76.6](v1/graphics.md) | [86](v2/graphics.md) | [94](v3/graphics.md) |
| 导演 | [75](v1/director.md) | [84.4](v2/director.md) | [89](v3/director.md) |
| 界面与交互 | [79](v1/ux.md) | [85.7](v2/ux.md) | [93](v3/ux.md) |
| 测试 | [71](v1/qa.md) | [86.2](v2/qa.md) | [94.3](v3/qa.md) |
| 普通观众 | [80](v1/viewer.md) | [86.5](v2/viewer.md) | [84](v3/viewer.md) |
| **七份报告均分** | **73.94** | **84.76** | **90.33** |

每位审查者均按九项权重独立给出百分制总分，表中取七人算术平均，仅用于版本间比较。三轮都没有达到 95 分。新版修改不会追溯加分。各自检查的史料、镜头、音频和硬件范围见对应报告。

## 定位证据

- [第一轮复核脚本及数据](../output/playwright/v1/)、[第二轮](../output/playwright/v2/)和[第三轮](../output/playwright/v3/)按审查者分目录保存。网页地址采用实测端口 1921、1922 和 1923。须先将相应标签构建并在本地提供服务。请将时刻与版本一同记录，后来插入的事件会改变行号。
- 报告中的原图和验证音频随本地证据目录保存。仓库包含可执行审查脚本、记录、第三轮报告直接链接的截图和[代表性实机图](../docs/screenshots/)。未授权再发布的档案扫描件不入库。
- 性能计数指本机浏览器的回调或同步测量。不同脚本的采样方式和设备负载有差别。详细条件、首次和重复播放时间见报告和 [回归数据](../output/verification/)。

## 修订版复测范围

[修订 618e3fa](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.3.1) 修复爆炸前减速、投影到沉没舰段的火焰、手机互射距离重复、章节编号折行及 G38 电报索引。详见[航速复核](../docs/制作日志.md#第三轮审查后的航速修订)、[12 组浏览器回归](../output/playwright/v3patch/main/report.json)、[Chrome](../output/playwright/v3patch/main/check-chrome.json) 和 [Edge](../output/playwright/v3patch/main/check-msedge.json) 的解包测试。补丁沿用原第三轮评分参考，不另行赋分。

## 导演与自由观察补丁

[独立操作复核](controls.md)包含拖动与滚轮、持续按住鼠标跨越切舰时点、WASD 接管、R 恢复和纯净模式的实际截图。此补丁只调整操作，不改动战役数据库或以往的评分。

## 转弯、飞近与播放补丁

[三维交互与运动复核](motion.md)抽查巴勒姆号转向、远舰飞近、查档与加减速。针对手动慢放时只显示原始倍率的问题，底栏增加实际慢放值。[独立复测](motion-recheck.md)覆盖慢放起止时刻、法兰克福号查档、狮号转弯，记录了快速换档后的短时旧提示。已在重新选择倍率或跨越慢放边界时清除旧提示。两份报告保留各自测试时的表现。

[最终倍速确认](rate-confirmation.md)在 16:02:00 连按 0 后立即改选 2×，再开启慢放并按 +，实测慢放结束后恢复 5×，全程保留导演视角。
