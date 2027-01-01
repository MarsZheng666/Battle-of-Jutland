# 版本记录

## v1.0.0-alpha.3.3

- 三维战场左键点舰名或舰体，镜头飞近后进入单舰跟随。右键单击查看档案，拖动不触发点击。海图交互不变。
- 按 + 和 − 调整导览节奏或手动倍率，0 恢复默认导览速度。可在暂停或播放中操作，导演继续按时间轴切舰。
- 命中与爆炸强调段的基准速率提高 25%。手动沉没慢放改为 0.5×，生效时底栏显示实际慢放值。菜单换档后清除过期提示。
- 转弯时外舷下沉，出弯逐渐回正。外倾由航迹和舰宽推算，波浪与战损单独叠加。重新计算推演射表、炮塔回转及射界检查。
- [核验与独立复测](docs/交付核验.md#后续操作补丁)涵盖 95 项自动测试、12 组浏览器回归与两款浏览器上的专项操作。

## v1.0.0-alpha.3.2

- 电影导演中拖动鼠标、滚轮缩放只调整当前镜头。按住鼠标跨过切镜点也会准时切舰，再拖动便以新舰为中心。界面用「重置取景」表示仍在电影导演中。
- W、A、S、D 任一键直接进入自由观察，D 只向右移动。按 R 返回电影导演或重置当前构图。纯净观看也支持这些快捷键，输入框和档案面板保留自身的键盘操作。
- 88 项自动测试和 12 组浏览器回归通过。[Chrome](output/verification/camera-input-chrome.json) 与 [Edge](output/verification/camera-input-msedge.json) 分别检查 20 个步骤，覆盖跨舰、按键重复、海图、纯净模式和文本框保护。

## v1.0.0-alpha.3.1

[修订源码 618e3fa](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.3.1) · [预构建版 ae59ac7](https://github.com/MarsZheng666/Battle-of-Jutland/tree/viewer-v1.0.0-alpha.3.1) · [交付检查](docs/交付核验.md)

- 根据第三轮审查修正三艘战巡爆炸前航速、虎号分绕、吕措夫号自沉电报排序、断裂舰段火焰入水，以及小屏标签与章节编号。
- 增加本机启动器及带许可清单的离线包。86 项测试、12 组浏览器回归通过，Chrome 和 Edge 打开解压包抽测通过。

## v1.0.0-alpha.3

[独立审查快照 31fb45c](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.3) · [模型集 aff6236](https://github.com/MarsZheng666/Battle-of-Jutland/tree/models-v1.0.0-alpha.3)

- 229 个叙事节点与 681 条史料索引。复核前卫巡洋舰攻击、阿卡斯塔号拖带、拿骚号与喷火号接触。细化螺旋桨与舵、装甲巡洋舰和驱逐舰的上层建筑及武备。
- 固定审查版 85 项测试通过。七份抽样报告均分 90.33，低于 95 分目标。

可在 [提交历史](https://github.com/MarsZheng666/Battle-of-Jutland/commits/main/) 定位一个具体快照。以下记录按功能归组，完整校勘过程见 [制作日志](docs/制作日志.md)。

- 第二轮七份[独立审查](reviews/README.md)均分 84.76，未达验收线。审查后校正 15 时 20 分的章节和虎号、新西兰号经过玛丽女王号残骸的方位，修正断桅旗索。
- 增加可编辑的全库 GLB 原版与压缩导出、实机启动和海面恢复测试、从序章播放入口、小屏解说分段、海图文字避让与指挥官的已收情报时间轴。

- 按新的展览要求去掉语音和相关控件。文字导览和字幕随时间轴显示，原有三路非语音音效独立调节。

## v1.0.0-alpha.2

[固定源码 4fa76f4](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.2) 对应 250 艘军舰、3 个附录对象、221 个叙事节点、309 个炮战时段、94 条鱼雷轨迹和 24 段照明推演。68 项自动化测试通过。这是独立审查的取样版本。

- [4fa76f4](https://github.com/MarsZheng666/Battle-of-Jutland/commit/4fa76f4) 夜间照射、识别灯、分舰档案跳转、遮挡和可重复性能检查。
- [c71cca4](https://github.com/MarsZheng666/Battle-of-Jutland/commit/c71cca4) 根据汉诺威号目击复原波美拉尼亚号前部沉没和舰艉翻覆。
- [610250e](https://github.com/MarsZheng666/Battle-of-Jutland/commit/610250e) 德国六艘前无畏舰、夜战队位与驱逐舰行动。
- [30b81e1](https://github.com/MarsZheng666/Battle-of-Jutland/commit/30b81e1) 黎明的 L 11 号飞艇、接报时差和防空炮火。

- 补充 64 艘主力舰的用弹对照、英方四级早期无畏舰的结构与射界、吕措夫号战损和原始炮表校勘。修复同一帧跳时开档读到旧状态的问题。
- [69c6969](https://github.com/MarsZheng666/Battle-of-Jutland/commit/69c6969) 扩充 250 艘的建造、动力、同级舰与战斗记录。分开编列本役损失和幸存舰的战后经历。
- [54dc8a8](https://github.com/MarsZheng666/Battle-of-Jutland/commit/54dc8a8) 导演跟舰时支持环绕，按出膛时点朝向交战目标。炮弹与鱼雷轨迹可分开关闭。提高舰名字号下限，解说内的舰名与指挥官附国别。
- [3358b97](https://github.com/MarsZheng666/Battle-of-Jutland/commit/3358b97) 改进爆燃烟团、水柱和风致扩散。
- [0fa841a](https://github.com/MarsZheng666/Battle-of-Jutland/commit/0fa841a) 根据战报修订德方转向、掩护和雷击轮次。
- [1899aae 至 03ea1f0](https://github.com/MarsZheng666/Battle-of-Jutland/compare/8806385...03ea1f0) 调整慢放、拖带与接触、夜航、航速和指挥官可见情报。重建多型舰的上层设施、炮位和射界。扩充战报、信号、测距对照和海上附录。

## v1.0.0-alpha.1

[固定源码 68d202b](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.1) 包含首轮可运行展览。首轮评审之后另行提交 [报告 8806385](https://github.com/MarsZheng666/Battle-of-Jutland/tree/8806385/reviews/v1)。七个角色的实机审查未通过目标分数，首轮结果不适用于后续版本。
