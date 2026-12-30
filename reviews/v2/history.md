# 日德兰海战 v2 独立审查 · 海军史

**审查版本 4fa76f4，独立评分 80.5 / 100。暂不建议按历史研究或博物馆终验版本验收。** 战役各阶段可以连续浏览，资料卡能区分原报告与模型推算。影响教学判断的三个问题是玛丽女王号沉没时后舰的避让方向、部分主力舰有据可查的射击缺席，以及第四轻巡洋舰分队拦截的位置和时序。

## 测试方法与证据

在 127.0.0.1:1922 的固定版本上，用 Playwright 实际启动 Chrome 159、D3D11、RTX 4070 Laptop GPU，视口 1920 × 1080。正常点击拖动、播放及截图之外，用 inspect 接口抽取运行中的瞄准、发射、弹着和航迹，用与该提交相同的采样模块复算距离。下文一律 GMT，t 为 1916 年 5 月 31 日零时起的秒数。截图可在[证据目录](../../output/playwright/v2/history/)按序号查找。[交互记录](../../output/playwright/v2/history/watch.json)含 169 项动作记录，[炮术与声音采样](../../output/playwright/v2/history/probe.json)、[编队与射程复算](../../output/playwright/v2/history/history.json)、[细部比较](../../output/playwright/v2/history/compare.json)、[避让及雷迹采样](../../output/playwright/v2/history/traces.json)各有同名 mjs 脚本。采用分段播放与定点停帧，未逐秒看完 42 小时 20 分钟。

## 需要修正的史实及战术表现

### 高 1　虎号从错误的一侧绕过玛丽女王号

在 [?t=59160&view=tactical&ship=queenmary](http://127.0.0.1:1922/?t=59160&view=tactical&ship=queenmary) 放大战术图，播放至 16:27。对照[爆炸时](../../output/playwright/v2/history/56-queen-59160.jpg)、[58 秒后](../../output/playwright/v2/history/56-queen-59218.jpg)及[虎号上空](../../output/playwright/v2/history/57-tiger.jpg)。按 0.25 秒采样，16:26:58.25 两舰中心最近 262 米。玛丽女王号艏向 159°，虎号在其真方位 232°，横向位于右舷约 251 米。改用虎号自身航向 143° 作基准仍在右侧。随后新西兰号于 16:28:46 几乎压过已消失的沉没位置，不能据此判为穿模。

[英国官方战史 Corbett 第三卷图 25 附近](https://www.naval-history.net/WW1Book-RN3b.htm)及[德国战史 Groos 英译本印页 64](../../output/playwright/v2/history/Groos-80.png)都描述虎号从左侧、新西兰号从右侧通过。英方[虎号报告印页 155](../../output/playwright/v2/history/Admiralty-203.png)对爆炸时刻和距离另有估计。优先校正两条航迹的相对侧别和先后，不必把某一秒或米数当成确定值。重算时检查前后两分钟的横向间隔、避让转弯及炮塔指向。

另见 history.json 中 ships 数据。爆炸前 60 秒、30 秒及当秒玛丽女王号依次为 24.07、22.67、12.32 节，无敌号在 18:29 到 18:30 也从约 20.5 降至 9.5 节。建议检查终点插值是否把沉没后的减速提前，保留中弹前的惯性。[McCartney 的海底考古研究](https://www.seawarmuseum.dk/cgi-files/mdmgfx/IJNA%20IJM%20Indef%20%26%20V4%20June%202017.pdf)讨论了不倦号可能提前减速的独立假说，不能将其套用到其他两舰。

### 高 2　多艘战列舰有实录却全程无主炮射击，另一些舰明显过密

打开[英舰卓越号 Superb](../../output/playwright/v2/history/48-superb.jpg)及[德舰 Kaiserin](../../output/playwright/v2/history/49-kaiserin.jpg)的火控页，对照 18:15–18:40、19:10–19:30 的动画与 probe.json。网页说明演示的零表示未编排，这一点应保留。但这些缺口会改变观众对展开后双方火力分布的判断。

- 英国海军部[Superb 交战记录](../../output/playwright/v2/history/Admiralty-466.png)及[后续记录](../../output/playwright/v2/history/Admiralty-469.png)记载 18:26:50 右舷 80°、约 10,400 码的三烟囱巡洋舰，以及 19:20 被认为是德弗林格号的目标。模型全程未安排该舰开火。
- Groos 记载了[德舰的射击目标](../../output/playwright/v2/history/Groos-116.png)、[主力交火](../../output/playwright/v2/history/Groos-124.png)和[对厌战号的射击](../../output/playwright/v2/history/Groos-126.png)。模型中皇后号无主炮开火，腓特烈大帝号仅在夜间向黑太子号射出 4 发，柳特波德摄政王号仅向卡利俄佩号射出 4 发。德方印页 110 所载回转后东弗里斯兰号对厌战号的两轮齐射亦缺，模型只在夜间向黑太子号开火。虎号报告印页 155 还记载 16:34 六英寸炮对鱼雷艇射击，模型副炮零发。
- 按[藤本第 51 页](../../output/playwright/v2/history/Fujimoto-57.png)及[第 52 页](../../output/playwright/v2/history/Fujimoto-58.png)的耗弹统计口径检查运行时弹数。有主炮正值的 61 艘中，33 艘差距超过 20%。模型发数 / 表中发数分别为皇家公主号 699 / 230、虎号 606 / 303、铁公爵号 189 / 90、腓特烈大帝号 4 / 72、皇后号 0 / 160、Superb 0 / 54、Oldenburg 0 / 53、Posen 0 / 53、Rheinland 0 / 35。皇家公主号仅首段 46 分钟演示就用了 290 发。

建议先补报告能约束的射击时段、目标类别和方位。识别存疑时用舰群、舰级或待定目标表达。按各舰可用炮、间断观测、转火和全役耗弹预算抽取齐射，单独校准副炮，勿凭总数反推未经证实的命中。统计表有口径差异，不能当成逐发日志。

### 高 3　19:22 第四轻巡洋舰分队的拦截射距与开火时间难以同时成立

转到 [?t=69720&view=tactical&ship=calliope](http://127.0.0.1:1922/?t=69720&view=tactical&ship=calliope)，对照[事件说明](../../output/playwright/v2/history/43-notes-69720.jpg)、[射程](../../output/playwright/v2/history/44-range.jpg)和[19:28 海图](../../output/playwright/v2/history/61-torps.jpg)。[英方报告 D296](../../output/playwright/v2/history/Admiralty-394.png)记 19:22 下令行动并于 8,000–9,000 码开火，[另一记录 D385](../../output/playwright/v2/history/Admiralty-497.png)记 19:28。应保留两者时差。后者还提供了可检验的友舰交叉方位。该时刻不挠号应在东南约 1.83 千米，模型为 121°、6.31 千米。乔治五世号应在东北偏东约 6.40 千米，模型为 45°、7.02 千米。可先查不挠号位置和两份报告的时钟，避免直接平移整个轻巡分队。

网页诚实列出史料代表值 7.77 千米与模型约 16.2 千米。选定的 S51 在 19:22 距卡利俄佩号 16.15 千米，显示射程 14.2 千米。实际首发在 19:26:15，中心距仍为 14.51 千米，19:28 约 14.28 千米。坚定号对 S52 也从 16.05 千米开始，19:24:50 才首发。中心距与预瞄射距有别，此处问题是拦截位置和叙事同步。19:25–19:35 以 0.5 秒步长比较 31 条德国雷迹与该分队五舰，最近同时距离仍有 4.49 千米。D296 所报舰艏前及航迹间穿越的威胁缺少近场表现。这个计算不能排除鱼雷曾穿过先前或未来的航线。

建议以双方战图复核第九鱼雷艇队的航向、分队位置和实际能见度。19:25 G41 距 7.97 千米，19:26:15 V44 距 8.39 千米，可作候选检验。仅凭距离不足以认定具体艇号。若仍不能判明，临时使用编队级目标，明确区分发现、下令、首次有条件射击和雷迹目击。

### 中 4　阿贾克斯号 19:10 的目标选择不符合邻舰报告和本模型的几何关系

[英国海军部印页 112](../../output/playwright/v2/history/Admiralty-146.png)记录猎户座号 19:09 右舷 60° 发现疑似德弗林格级，约一分钟后阿贾克斯号对很可能同一舰在 19,000 码射出一轮近弹，19:15 猎户座号以同一报告距离开火。[阿贾克斯号战斗经历](../../output/playwright/v2/history/70-ajax.jpg)把对象具体化为德弗林格号，猎户座号却已选吕措夫号。D296 另记 19:15 西方有鱼雷艇伴随的单艘战巡，附带问号的识别为吕措夫号。

[按两舰各自所在位置复算](../../output/playwright/v2/history/orion.json)，19:09 猎户座号看吕措夫号恰为右舷 60°、15.69 千米，看德弗林格号为 88°、9.11 千米。19:10 阿贾克斯号到两目标分别为 15.47 与 9.17 千米，相比报告的 17.37 千米前者更接近。建议同列吕措夫号为较可信的重建对象，保留原文舰级及误认可能。将该轮近弹、第四轻巡洋舰分队遮断视线写入事件条件。按首选目标复算全部测距条目，372 条中 270 条有可比距离和指定舰，平均绝对差 1.15 千米，46 条差逾 2 千米。另有报告射距的 98 个交火段中 26 个起始距离差逾 2 千米。时钟、目标、测距误差会影响这些数，不能全部判错。[复仇号保留备选目标](../../output/playwright/v2/history/50-revenge.jpg)的做法值得沿用。

### 中 5　时间正走时章节倒退，战术图比例尺与舰影相叠

- 依次跳转 [15:10](../../output/playwright/v2/history/41-chapter-54600.jpg)、[15:20](../../output/playwright/v2/history/41-chapter-55200.jpg)、[15:22](../../output/playwright/v2/history/41-chapter-55320.jpg)。事件 20、21、22 对应章节索引 3、2、3，15:20 的侦察报告退回结束于 15:10 的「海平线上的商船」。将事件 21 纳入新章，或把 15:10–15:20 的侦察过程留在上一章并同步边界。加入章节顺序与标题起止校验。
- 1080p 选卡利俄佩号、19:22 战术图，左下 5 千米刻度压在桅杆和烟囱上。[全屏](../../output/playwright/v2/history/66-legend.jpg)及[原尺寸裁切](../../output/playwright/v2/history/legend.png)可见。比例尺应避开选舰栏，缩放时仍清晰可读。

### 低 6　虎号误认时刻差一分钟

[15:45 事件说明](../../output/playwright/v2/history/69-Tiger-clock.jpg)把误认兴登堡号写成 15:46。[报告印页 155](../../output/playwright/v2/history/Admiralty-203.png)的识别记录在 15:45，15:46 是分派左起第四艘为射击目标。建议只改注释及对应出处描述。

## 已核实的部分及独立评分

[英国皇家海军](https://www.royalnavy.mod.uk/news/2016/june/02/160602-the-royal-and-german-navy-remember-the-battle-of-jutland)的参战舰数和[德国联邦国防军军事史研究中心](https://zms.bundeswehr.de/de/publikationen-ueberblick/zmg-2-2026-jentzsch-skagerrakschlacht-6106938)所用损失口径，与[终章](../../output/playwright/v2/history/54-losses.jpg)及库中英 151、德 99、损失 14 和 11、死亡 6,094 和 2,551 一致。参战舰中英方战列舰 28、战巡 9，德方无畏舰 16、前无畏舰 6、战巡 5。[首次开火](../../output/playwright/v2/history/55-contact.jpg)采用 14:28 GMT，对应[舍尔回忆录所用德国夏令时](https://www.naval-history.net/WW1Book-Adm_Scheer-Germanys_High_Sea_Fleet.htm) 16:28 及 [Groos](../../output/playwright/v2/history/Groos-68.png) 15:28。资料库 221 件事件中 188 件标约时，161 项战损、309 段炮战、94 枚鱼雷、24 项探照、11 次转移、5 次协助、4 次接触及事件的引文键均可解析到 618 条资料。此为索引完整性检查，未逐条鉴定原文。

抽查[英德战图](https://www.jutland1916.com/maps/)中的 Harper V、X 与 Groos 15、23，核对向南奔驶、主力展开、德舰回转与第二次交锋的大尺度方位。未将图像逐点配准。15:48 和 15:52 德弗林格号至皇家公主号实测 14.82、12.35 千米，与 Corbett 引述的约 15、11.9 千米接近。英六列先导舰 18:05 艏向 168°–169°，18:12 转至 118°–119°，[18:15 展开令](../../output/playwright/v2/history/68-signal.jpg)之后乔治五世号 18:26 已到 109°。德队序首为国王号，第八为旗舰。18:33–36、18:55–59 旗舰分别从 44° 至 204°、264° 至 75°。19:17–19 国王号由 92° 至 196°，旗舰由 72° 向左至 326°，能表现不同转向路径。

| 项目 | 评分 | 实测依据与保留 |
|---|---:|---|
| 历史准确性与资料可靠性 | 20.5 / 25 | 参战与损失口径、时制与大部分重点时点可追溯。扣分集中在错误避让、特定目标识别及实录未进入模拟。 |
| 舰艇建模精度 | 12 / 15 | 在舰历侧视中将十艘重点舰与照片对看，另查[狮号](../../output/playwright/v2/history/53-lion.jpg)、[厌战号](../../output/playwright/v2/history/53-warspite.jpg)、[德弗林格号](../../output/playwright/v2/history/53-derfflinger.jpg)俯视与炮位，能区分中部 Q 塔、尾部阶梯炮组等。[德舰照片](../../output/playwright/v2/history/51-derfflinger.jpg)提示了战后桅型变化。未逐舰按 1916 年线图验证索具及各级细节。 |
| 战役完整性与战术逻辑 | 11.5 / 15 | 16 章可追至[黎明](../../output/playwright/v2/history/36-dawn.jpg)、[触雷](../../output/playwright/v2/history/37-mine.jpg)及终章。主力展开和回转可读，第四轻巡洋舰分队拦截和双方火力分配仍需修正。 |
| 海洋、光影及环境质量 | 8.5 / 10 | [白昼](../../output/playwright/v2/history/11-sea.jpg)、[黄昏](../../output/playwright/v2/history/32-dusk.jpg)、[夜战](../../output/playwright/v2/history/33-night.jpg)水面、烟、反光和识别难度有明显变化。铁公爵号处 20:07、22:23、02:10 太阳高度约 −0.23°、−10.45°、−5.84°，18 时前后西风转向。各舰实际雾带、烟幕遮蔽未校准。 |
| 战斗动画与物理表现 | 7.5 / 10 | 运行时生成 4,213 轮，15:48 德弗林格号首轮飞行 24 秒左右。独立停帧检查[不倦号两次爆炸](../../output/playwright/v2/history/42-action-57768.jpg)、[玛丽女王号艏沉](../../output/playwright/v2/history/42-action-59176.jpg)和[无敌号断体](../../output/playwright/v2/history/27-inv-after.jpg)，可辨差异。部分沉没前异常减速，雷袭空间关系薄弱。 |
| 电影镜头与叙事表现 | 8 / 10 | 实操九个视角、四位指挥官、真实比例及增强模式。[首屏](../../output/playwright/v2/history/01-arrival.jpg)能看向交战方向，[拖动](../../output/playwright/v2/history/03-orbit.jpg)保持导演及狮号焦点，能恢复。海平线上的敌舰很难识读，未遍查每次开火取景。 |
| 网页设计及交互体验 | 4.5 / 5 | 测试播放、快慢、事件和日期跳转、拖动、舰历、史料、命令、字幕、慢动作、纯净、全屏、20 项图层及[关闭](../../output/playwright/v2/history/62-traces-off.jpg)和[恢复](../../output/playwright/v2/history/63-traces-on.jpg)轨迹。讲解可见英德标识。选吕措夫号从 [18:33](../../output/playwright/v2/history/10-rail1.jpg) 拖至[午夜](../../output/playwright/v2/history/10-rail2.jpg)再[返回](../../output/playwright/v2/history/10-rail3.jpg)，两张 18:33 图 SHA-256 相同。章节倒退及比例尺遮挡仍存在。 |
| 音效与沉浸感 | 3.5 / 5 | 四路音量可调，48 kHz 音频上下文运行，六个缓冲解码成功，约 3.6 秒采样中环境、音乐及战斗通道均有信号。系统中文语音可用。未以人耳或实体扬声器验证空间方向、声延迟、旁白质量及配乐授权。 |
| 性能与稳定性 | 4.5 / 5 | 四档及自动可切换。八段约 31 秒的动画帧回调均值各为 90–143 FPS，95 分位间隔 8.3–16.6 毫秒，最大单帧 43.3 毫秒。控制台和页面未捕捉错误。慢动作下不倦号、玛丽女王号性能取样结束于爆炸前，爆炸形态另行跳转查看。帧回调不等同显示器实交付，未测 2K、4K、其他硬件、浏览器及长时间运行。 |
| **合计** | **80.5 / 100** | 此为历史审查角色的独立评分。建议先回归前三项高优先级问题，再以双方记录和运行时几何复验。 |


