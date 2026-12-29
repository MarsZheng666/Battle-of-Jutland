# 日德兰海战 v1 独立审查 · 舰船建模

**结论为 68 / 100，未通过。** 本轮以舰型和武备是否可信为主要判断依据。不倦号中烟囱位置、德舰炮廓、跨舰级套用的鱼雷管与推进轴、受损炮塔瞬时复位并继续生成炮口焰，均会影响历史教学。应先修这些问题，再讨论涂装和旧化。

固定版本为 `68d202b`，实测地址为 [本地展览](http://127.0.0.1:1921/?inspect=1)。运行环境为 Windows、Headless Chrome 159、WebGL 2、ANGLE D3D11、NVIDIA GeForce RTX 4070 Laptop GPU。时间均为 GMT，5 月 31 日 00:00 对应 t=0。全程使用独立浏览器上下文。判定依据为 [验收要求](../../docs/验收要求.md) 第 1 至 10 项。

## 审查方式与证据范围

- 通过网页操作检索、翻阅并截取 29 艘舰的三维、侧视、俯视图，含全部十艘重点舰。另逐一载入 250 艘档案高模，覆盖 76 个建模键。核对主炮、烟囱、几何差异，并对默认 3° 仰角炮管中心线做相交筛查。没有逐舰人工鉴定 250 艘舰的所有细节。
- [初始快照](../../output/playwright/v1/models/snapshot.json)包含运行时舰表、尺寸、照片来源、站位和时点。[逐舰几何](../../output/playwright/v1/models/geometry.json)包含炮管与固定网格的相交坐标、模型标识和档案灯光。[按舰级汇总](../../output/playwright/v1/models/by-class.json)基于运行数据和固定版本生成分支复算。副炮数为 null 表示该统计脚本未计算该种炮廓，不能解释为零。
- 参考资料以网页展示的史料原图、格林尼治皇家博物馆线上图纸和其他舰史资料交叉比对。馆藏图纸用馆方浏览器阅图窗口观察，不转存馆方原图。原始设计、建成图、日德兰当天照片和战后照片分开使用。宽高与位置估算只用于识别显著偏差。
- 实测脚本和 287 张截图存于[证据目录](../../output/playwright/v1/models/)。[交互记录](../../output/playwright/v1/models/controls.json)、[逐帧时点](../../output/playwright/v1/models/controls-log.json)及[实播帧率与炮角](../../output/playwright/v1/models/performance.json)可供复查。事件图文件的后缀是计划采样偏移，播放中的时点以画面左下角时钟为准。日志在截图返回后记录，可能稍晚。没有读取其他审查结果。

## 优先整改

### M1　严重 · 不倦号中烟囱位置改变了舰型识别特征

打开舰艇档案，搜索 `indefatigable`，对比[侧面](../../output/playwright/v1/models/indefatigable-side.png)、[俯视](../../output/playwright/v1/models/indefatigable-top.png)与[同屏照片](../../output/playwright/v1/models/indefatigable-card.png)。现版将第一、第二烟囱挤在 P 塔之前，P、Q 两座翼炮塔之间整段留空。

| 参考 | 自艏至艉的三个烟囱中心 | 前间距 / 后间距 |
|---|---|---:|
| [格林尼治 NPB4384，艇甲板和舰桥设计图，1∶48](https://www.rmg.co.uk/collections/objects/rmgc-object-58341) | 阅图窗口中纵向对齐的三个烟囱孔约 585、407、235 px，艏向右 | 约 1.03 |
| [IWM Q 75281 图像及馆藏号](https://commons.wikimedia.org/wiki/File:Battlecruiser_HMS_Indefatigable_-_IWM_Q_75281.jpg)，项目 960 px 宽版本 | 约 595、456、330 px，艏向右 | 约 1.10 |
| 网页 `data/plans.mjs` 第 28–30 行 | 28.65、17.60、−26.54 m，舰中为零、向艏为正 | 0.25 |

[舰史及照片解说](https://www.benjidog.co.uk/battleships/HMS%20Indefatigable.php)将 Q 塔描述为紧接中烟囱之后，P 塔在左舷靠前。该舰与同级新西兰号共用布局。按照片粗估，可从局部 x 约 +25、−4、−30 m 开始校准。最终需用建成图并排复核 P、Q 塔座、通风筒、艏楼断口及射界。不得直接把照片估算值当成精确施工数据。

**另有武备疑点。** `data/classes.txt` 第 18 行把两舰的鱼雷管列为 2 × 533 mm。[Navypedia 建成记录](https://navypedia.org/ships/uk/brit_bb1_indefatigable.htm)列三具 450 mm 级管，上述舰史说明约 1915 年撤艉管，[Naval Encyclopedia](https://naval-encyclopedia.com/ww1/uk/indefatigable-class-battlecruisers.php)列两具 18 英寸管。现有资料支持本役采用 18 英寸级，按英制换算约 457 mm。建议补核两舰改装记录并注明口径表示法。

### M2　严重 · 炮塔失效瞬间复位，停用炮塔仍有齐射火焰

1. [15:59:59.47 开始跟随狮号](http://127.0.0.1:1921/?inspect=1&view=follow&ship=lion&t=57599.47&speed=1)，按播放。实播两帧 t=57599.9942 → 57600.0011，Q 塔由 263.58° 跳到 180°，仰角由 10.02° 跳到 1.6°。两帧相隔约 6.9 ms。见[中弹前](../../output/playwright/v1/models/lion-action--0d01.png)、[中弹后](../../output/playwright/v1/models/lion-action-0d01.png)和[实播记录](../../output/playwright/v1/models/performance.json)。
2. [16:00:53.096 暂停跟随](http://127.0.0.1:1921/?inspect=1&view=follow&ship=lion&t=57653.095634)，向下拖动提高机位。Q 塔炮管朝艉，状态为 disabled，仍在左舷虚空处出现第四组齐射火焰。对照[齐射前](../../output/playwright/v1/models/lion-disabled--50.png)、[齐射时](../../output/playwright/v1/models/lion-disabled-518.png)与[四个冲击光源、角度记录](../../output/playwright/v1/models/disabled.json)。甲板上的持续燃烧与舷外新生的炮焰可清楚区分。
3. 同样用 [±0.01 秒采样](../../output/playwright/v1/models/angles.json)，德弗林格号 X 塔 19:13:00 由 319° 跳到 180°。不倦、玛丽女王、无敌三舰一进入损失过程，全主炮即归位。无敌 A 塔由 132° 跳到 0°。

`src/scene/fleet.mjs:13` 对失效、无齐射直接返回待机角，`src/sim/campaign.mjs:112` 在开始沉没时清空齐射。`src/scene/effects.mjs:138–144` 只校射界，未按开炮时刻过滤失效炮塔。第 174–178 行以舰中心为弹体水平起点。建议按每次齐射保存有效炮塔、炮口矩阵及发射时间，统一驱动炮管、烟焰、弹体和声源。损伤时冻结最后可用角度，停火后的回转应有限速，并能从任意时刻重建。

### M3　严重 · 多舰炮管穿过后桅、艏楼或机库

在档案侧视和俯视中滚轮放大。对 250 艘舰逐个读取最高细节模型，在炮管本地坐标取各管轴，变换到舰体坐标，与固定网格逐三角形求交。剔除从枢轴起 0.32 倍炮室纵深以内的结果。**138 艘、39 个建模键命中筛查。** 其中包括栏杆、细索等，不能将所有命中均计为重大碰撞。该方法也不检出仅管壁擦碰、炮塔间碰撞和大多数动态射界冲突。

| 可复核样本 | 直接证据 | 建议 |
|---|---|---|
| V27、鲨鱼号 | [V27 侧视](../../output/playwright/v1/models/v27-section.png)及[俯视](../../output/playwright/v1/models/v27-deck.png)、[鲨鱼侧视](../../output/playwright/v1/models/shark-section.png)。中炮穿后桅。V27 中心线与桅身交点约为 x=−18.554、−18.960 m，z=0 | 修正后桅、枪炮平台和管架站位。按舰级布置，不可共用全长百分比 |
| 恩加丁号 | [俯视](../../output/playwright/v1/models/engadine-deck.png)及[侧视](../../output/playwright/v1/models/engadine-section.png)。两个后炮座藏在机库，炮管从侧壁 x=−35.785、z=±5.245 m 伸出，仅余约 0.69 m 至炮口 | 核查改装后的机库范围与后炮位置。按[历史照片](https://commons.wikimedia.org/wiki/File:HMS_Engadine.jpg)调整舰尾作业区及斜烟囱 |
| 不倦、塞德利茨 | [不倦侧视](../../output/playwright/v1/models/indefatigable-section.png)、[塞德利茨俯视](../../output/playwright/v1/models/seydlitz-deck.png)。P、E 翼炮各有一根中心线穿艏楼断面，首交点分别 x=14.010 与 16.542 m | 复核断面退让、炮座高度及停放角 |
| 乔治五世、阿金库尔 | [乔治五世 Q 塔](../../output/playwright/v1/models/kinggeorgev-section.png)、[阿金库尔中部](../../output/playwright/v1/models/agincourt-section.png)有明显遮挡或插入。后者 C、D、E 三塔均有命中 | 对全部可转炮塔做带半径的扫掠测试，名单见逐舰几何文件 |

[铁公爵 Q 塔俯视](../../output/playwright/v1/models/ironduke-deck.png)在投影中与后室重叠，但中心线筛查没有命中。未将这处投影重叠计为已证实的穿模。

### M4　严重 · 67 艘艇的鱼雷管数与本舰档案冲突，部分副炮数量也不一致

`src/models/gunnery.mjs:142–149` 的管数分支均为 2，两座管架固定在 −0.15、−0.27 倍全长。140 艘归入 torpedo 模型的舰艇中，26 艘档案列 2 管，41 艘列 6 管，72 艘列 4 管，另 1 艘布雷舰未给数量。只有明确写成 2 或 6 的计入 67 艘。

- Acheron 10 艘及 Acasta 16 艘归入 2 管组。[鲨鱼俯视](../../output/playwright/v1/models/shark-top.png)可见两座双联。参照[英国驱逐舰资料 Acasta 段](https://navistory.com/naval-encyclopedia/ww1/uk/british-destroyers)，应有两具单管。
- V25、S31、G37、B97、G101、S49、V67、G85、V48、G41、V43 共 41 艘归入 6 管组。[V27 档案](../../output/playwright/v1/models/v27-card.png)与[甲板](../../output/playwright/v1/models/v27-top.png)冲突。[V25 技术表](https://navypedia.org/ships/germany/ger_dd_v25.htm)明确给出两双联加两单管。即使总数为四，仍应注意[德国 V1 的四具单管](https://www.navypedia.org/ships/germany/ger_dd_v1.htm)与双联的区别。
- 由 `data/plans.mjs:140–170` 及 `gunnery.mjs:125–130` 复算，副炮实际生成数 / 档案列数分别为 Caroline 6/8、Calliope 6/8、Cambrian 0/6、Bristol 6/10、Edinburgh 4/10、Colossus 和 Neptune 各 19/16。[卡罗琳俯视](../../output/playwright/v1/models/caroline-top.png)可直接数出每舷三座，另见[卡罗琳舰史](https://www.historyofwar.org/articles/weapons_HMS_Caroline.html)。这些是与项目内部数据的冲突，尚未逐一证实每项档案值就是本役实装数。

建议把各炮座、管架的单联或双联、横向偏置及甲板层写入舰级数据。以生成后的实际武备清单做断言，碰撞时阻止错误模型通过检查，避免自动跳过炮位。

### M5　严重 · 德弗林格与吕措夫的 150 mm 炮廓变成露天甲板炮

[吕措夫细节](../../output/playwright/v1/models/lutzow-detail.png)、[德弗林格俯视](../../output/playwright/v1/models/derfflinger-top.png)清楚显示，圆形炮罩逐个立在甲板边缘，没有供炮廓安装的连续围壁、射孔及上覆结构。两舰一舷分别七座和六座的数量差别有保留，正确的单杆前桅也应保留。参照[德弗林格级结构与装甲分区](https://navistory.com/naval-encyclopedia/ww1/germany/derfflinger-class-battlecruisers.php)的二级炮廓说明。[德弗林格战后照片](https://commons.wikimedia.org/wiki/File:SMS_Derfflinger.PNG)可辅助看舷侧，不能用其战后三脚桅校正 1916 年前桅。

`src/models/gunnery.mjs:125–126` 把炮廓高度与艏楼是否升高绑定，两舰的 raise 为零，炮座遂全部移到甲板上。应独立定义炮廓甲板标高、装甲侧壁退让及开口，按当地船宽布置。对塞德利茨、腓特烈大帝等前后分层的德国舰也需逐段核对。

### M6　高 · 德国主力舰及英国装甲巡洋舰轴数错误

打开三维档案，向上拖到舰底，放大并平移至艉。现版 `src/models/hull.mjs:179` 按国籍和大类决定每舷轴数，全舰仅生成两轴或四轴。

| 实机艉部 | 模型 / 资料轴数 | 依据 |
|---|---:|---|
| [吕措夫](../../output/playwright/v1/models/lutzow-screws.png)、[德弗林格](../../output/playwright/v1/models/derfflinger-screws.png) | 2 / 4 | [推进装置与桨径](https://navistory.com/naval-encyclopedia/ww1/germany/derfflinger-class-battlecruisers.php) |
| [塞德利茨](../../output/playwright/v1/models/seydlitz-screws.png) | 2 / 4 | [Seydlitz 技术表](https://www.navypedia.org/ships/germany/ger_bb_seydlitz.htm) |
| [腓特烈大帝](../../output/playwright/v1/models/friedrichdergrosse-screws.png) | 2 / 3 | [Kaiser 技术表](https://www.navypedia.org/ships/germany/ger_bb_kaiser12.htm)。同级[柳特波德摄政王](../../output/playwright/v1/models/prinzregentluitpold-screws.png)实际双轴，需保留例外 |
| [防御](../../output/playwright/v1/models/defence-screws.png) | 4 / 2 | [Minotaur 技术表](https://www.navypedia.org/ships/uk/brit_cr_minotaur.htm) |

建议为各舰级设置桨轴站位数组并允许单舰覆写。近看螺旋桨为粗杆拼成的桨叶，艉舵也近似长方板，建议与轴数一并按轮廓重建。

### M7　高 · 同级差异、舰桥与甲板设施不足

- 250 艘高模共得到 107 种几何签名。签名取舰体顶点、索引、顶点色和主炮壳体、炮管顶点，未覆盖全部纹理、动画与运行时矩阵。单面旗帜也会改变签名，因此不能据此宣称有 107 套独立舰体设计。
- [厌战](../../output/playwright/v1/models/warspite-side.png)、[马来亚](../../output/playwright/v1/models/malaya-side.png)、[英勇](../../output/playwright/v1/models/geometry.json)三舰签名均为 `cd3b1bc8f2849b96`，固定部分均为 43,236 三角面。另有不屈、不挠两艘同级战巡的几何相同，详见 `inflexible`、`indomitable` 两条记录。各舰是否本应存在何种差别仍需逐舰取证，不能为了差异随意加件。
- `data/plans.mjs:182` 记录 searchlightWings、ownColours、forwardHood 等，`src/models/superstructure.mjs:50,75,161` 实际仅按 extendedBridge、flagship、foreStruts 分支。德方大型舰的救生艇在第 276 行统一省略，吊架和底座仍在。战备离舰的小艇需要按证据处理，空架不能直接断定史错。
- [狮号舰桥与艇架](../../output/playwright/v1/models/lion-detail.png)、[玛丽女王中部](../../output/playwright/v1/models/queenmary-pan.png)、[厌战](../../output/playwright/v1/models/warspite-detail.png)都使用近似的层叠舰桥、窗格和艇架。烟囱间设备密度、指挥平台和副炮掩体未充分还原。全舰族仅使用五组水线半宽系数，见 `src/models/hull.mjs:5–14`。应优先为重点舰导入原图站线、甲板层级、艇架和舰桥轮廓。现版 `data/plans.mjs` 开头提到的舰型图像说明文档在固定提交中缺失，缺少逐舰站位来源和改装截止日期。

### M8　中 · 档案橙光、边缘闪烁及局部材质问题

[腓特烈大帝](../../output/playwright/v1/models/friedrichdergrosse-detail.png)、[无敌](../../output/playwright/v1/models/invincible-detail.png)的中部炮塔在静态档案下有明显橙色底光。250 个档案模型的四个 uShock 强度初值均为 1。`src/scene/atmosphere.mjs:23` 创建默认四维向量，`src/scene/steel.mjs:159–173` 在展柜分支以后仍叠加战斗光。建议强度显式初始化为 0，并在展柜跳过冲击光。近看还可见烟囱口黑色阶梯、绳索断续、艇架接触阴影偏弱及甲板过于均匀。应先改善薄件抗锯齿和环境遮蔽，再增加表面旧化。

## 重点舰逐舰观察

下表长宽比来自网页档案参数，作同屏轮廓检查基准。主炮管数、烟囱数与站位配置在 250 艘舰内分别自洽，不能替代实舰逐舰校验。

| 舰艇 | 长宽比 | 主炮管 / 烟囱 | 审查要点 |
|---|---:|---:|---|
| [铁公爵](../../output/playwright/v1/models/ironduke-card.png) | 6.93 | 10 / 2 | [侧视](../../output/playwright/v1/models/ironduke-side.png)、[俯视](../../output/playwright/v1/models/ironduke-top.png)的中线五塔、烟囱和前桅关系与[1914 年 NPB4692 纵剖](https://www.rmg.co.uk/collections/objects/rmgc-object-58649)、[NPB4696 艏楼甲板](https://www.rmg.co.uk/collections/objects/rmgc-object-58653)大致相符。原图另有战后批注。重点补足桅前工作平台、测距和炮廓细节 |
| [狮](../../output/playwright/v1/models/lion-card.png) | 7.90 | 8 / 3 | [侧视](../../output/playwright/v1/models/lion-side.png)与[1915 年轮廓](https://commons.wikimedia.org/wiki/File:HMS_Lion_(Lion-class_battlecruiser).jpg)比，舰桥与烟囱组偏艏，按照片估计第一烟囱距艏约 49% 舰长，模型约 39%。需图纸复核，勿仅依斜摄照精定位 |
| [玛丽女王](../../output/playwright/v1/models/queenmary-card.png) | 7.85 | 8 / 3 | [俯视](../../output/playwright/v1/models/queenmary-top.png)与狮的中部烟囱尺寸及舰桥有小差别。[原图](https://commons.wikimedia.org/wiki/File:QueenMary.jpg)中后部副炮室和吊艇设施层次明显，现版更接近露天散放 |
| [无敌](../../output/playwright/v1/models/invincible-card.png) | 7.23 | 8 / 3 | [俯视](../../output/playwright/v1/models/invincible-top.png)保留 P 左前、Q 右后翼炮。[McCartney 舰体与残骸对比，图 5](https://eprints.bournemouth.ac.uk/30305/1/2013-Skyllis-12-Heft%202-MCCartney%20HMS%20Invincible.pdf#page=7)可供校核。实测[折断后 60 秒](../../output/playwright/v1/models/invincible-action-60.png)两端上翘，桅索依然过于完整 |
| [不倦](../../output/playwright/v1/models/indefatigable-card.png) | 7.37 | 8 / 3 | 前后翼炮间距确实较无敌更宽。中烟囱、P 塔断面及鱼雷口径见 M1、M3 |
| [厌战](../../output/playwright/v1/models/warspite-card.png) | 7.11 | 8 / 2 | [1916 年 5 月 31 日实战照片](https://commons.wikimedia.org/wiki/File:HMS_Warspite_and_HMS_Malaya_during_the_battle_of_Jutland.jpg)可见两座烟囱和前后两根桅杆。模型采用三脚前桅、单杆后桅。与同级差异见 M7 |
| [吕措夫](../../output/playwright/v1/models/lutzow-card.png) | 7.26 | 8 / 2 | 保留平甲板轮廓与双层主炮。[俯视](../../output/playwright/v1/models/lutzow-top.png)可见七对高置副炮，须做炮廓与四轴 |
| [德弗林格](../../output/playwright/v1/models/derfflinger-card.png) | 7.26 | 8 / 2 | [侧视](../../output/playwright/v1/models/derfflinger-side.png)未误用战后三脚桅。副炮、推进见 M5–M6 |
| [塞德利茨](../../output/playwright/v1/models/seydlitz-card.png) | 7.04 | 10 / 2 | [翼炮斜列可辨](../../output/playwright/v1/models/seydlitz-top.png)，对照[早期照片](https://commons.wikimedia.org/wiki/File:Seydlitz_underway.jpg)舰中吊杆、炮廓和桥翼过于简化。E 塔及双轴需改 |
| [腓特烈大帝](../../output/playwright/v1/models/friedrichdergrosse-card.png) | 5.94 | 10 / 2 | [早期照片](https://commons.wikimedia.org/wiki/File:SMS_Friedrich_der_Grosse2.jpg)可见两烟囱间相向吊杆及较厚的前桅。现版[中部](../../output/playwright/v1/models/friedrichdergrosse-top.png)空旷，另缺中央桨轴 |

## 战场、控制和性能

- [首屏](../../output/playwright/v1/models/first.png)直接看到狮号重炮射击、炮口照亮海面、远处纵队与煤烟。实点画面 (864,655) 正确打开狮号档案。实际切换导演、战略、战术、指挥官、空中、跟随、舰桥、海面、自由九种视角，切换指挥官、拖镜、缩放、键盘移动和恢复导演。[舰桥](../../output/playwright/v1/models/mode-bridge.png)有前方炮塔和水柱，缺少能提示舰桥所处位置的近处设备。
- 实播观察了[不倦](../../output/playwright/v1/models/ev20-3.png)、[玛丽女王](../../output/playwright/v1/models/ev24-33.png)、[无敌](../../output/playwright/v1/models/ev43-48.png)的爆炸与沉没过程，三舰损失轨迹有所区分。近景仍见笔直完整的舰体端部、缺少破片与内部截面，部分时段烟柱遮蔽主动作。检查了[六列部署](../../output/playwright/v1/models/ev36-0.png)、[厌战转向](../../output/playwright/v1/models/ev39-0.png)、[舍尔回转](../../output/playwright/v1/models/ev44-79.png)、[黄昏](../../output/playwright/v1/models/ev51-0.png)、[暮光](../../output/playwright/v1/models/ev57-0.png)、[夜间探照灯](../../output/playwright/v1/models/ev63-12.png)、[拂晓](../../output/playwright/v1/models/ev74-0.png)和[终章](../../output/playwright/v1/models/ev80-0.png)。夜间光束边缘生硬。海面高角度可见重复波纹及强烈镜像。
- 已操作播放暂停、±15 秒、前后事件、全部速度档、输入日期时间、章节及事件、从序章播放、回到开场、图层 16 项、恢复默认、真实与增强、海图缩放定位、史料四页签、照片、返回、筛选和重置、档案跟随定位、设置四档及自动、解说三档、统计/时间/慢放开关、指南、全屏、纯净观赏、混音和静音。所有 23 组脚本完成，未见页面异常、请求失败或浏览器控制台报错。未逐项验证每层绘制精度、所有外链、数据下载内容和每一个快捷键。
- 鼠标拖动顺序为 16:31:45.60 → 次日 00:12:35.64 → 14:20:00 → 16:31:45.60，始末抽查玛丽女王 x、z、俯仰、横摇、下沉量、损失标志与昼夜值一致。见[首次](../../output/playwright/v1/models/rail-23.png)和[返回](../../output/playwright/v1/models/rail-11.png)。图片记录共出现 LOD 0 至 3 四级，未沿全部距离连续排查跳变。
- 通过 [Web Audio 各总线采样](../../output/playwright/v1/models/disabled.json)，开场有环境、音乐、战斗三个独立非零信号，炮击期间战斗总线 RMS 一度约 0.117，静音后主输出为 0。检测到中文系统语音。没有用实体扬声器或耳机核听定位、音质与朗读，也未验证配乐许可。

| 窗口与场景 | 实际画布 | 采样时长 | 平均浏览器帧回调 / 秒 | 帧间隔 P95 |
|---|---:|---:|---:|---:|
| 1080p 开场 | 1920 × 1080 档位，首轮未单录画布值 | 4.5 s | 144.0 | 7.1 ms |
| [1440p 开场](../../output/playwright/v1/models/display2560.png) | 2560 × 1440 | 3.4 s | 144.2 | 7.1 ms |
| [2160p 窗口开场](../../output/playwright/v1/models/display3840.png) | 3392 × 1908 | 3.4 s | 144.2 | 7.1 ms |
| [1080p 无敌爆炸](../../output/playwright/v1/models/display1920.png) | 1920 × 1080 | 6.85 s | 143.9 | 7.0 ms |

以上为自动设置下的短时 requestAnimationFrame 记录。高画质限宽 3392，见 `src/scene/renderer.mjs:55`。不能据此推断原生 4K、实际显示器呈现帧率、集显或长时间运行结果。没有进行全程逐秒舰间碰撞测试和全史料校勘。

## 独立评分

| 维度 | 实得 / 权重 | 主要依据 |
|---|---:|---|
| 历史准确性与资料可靠性 | 17 / 25 | 有战报、年代与推演说明。烟囱布局、鱼雷口径和推进轴存在重要疑点或错误，站位来源不足 |
| 舰艇建模精度 | 7.5 / 15 | 真三维、主炮布局有区分。存在关键识别错误、多舰穿模、炮廓和同级差异不足 |
| 战役完整性与战术逻辑 | 12 / 15 | 16 章 81 时点覆盖多个关键阶段，战斗可用火力与效果不一致。未逐时复核全部航迹 |
| 海洋、光影及环境质量 | 7.5 / 10 | 光照、暮光、煤烟与波纹随场景变化，海面重复纹理和过强反射可见 |
| 战斗动画与物理表现 | 5.5 / 10 | 三种战巡损失可区分。炮塔瞬归位、失效塔仍发射、弹体起点和断裂外观需要整改 |
| 电影镜头与叙事表现 | 7.5 / 10 | 有转向、齐射和损失镜头，可接管恢复。若干损失近景被烟幕挡住，甲板镜头缺乏舰型个性 |
| 网页设计及交互体验 | 4 / 5 | 档案、时间恢复、核心控制通过抽测。250 条记录有 107 条本舰图像记录，同建模键有图的舰共 168 艘，不能保证全舰具备可靠实照 |
| 音效与沉浸感 | 2.5 / 5 | 实测有信号、静音可用。未核听的主观维度保留分值 |
| 性能与稳定性 | 4.5 / 5 | 本机抽测顺畅、未见报错。未验证原生 4K 及长时稳定性 |
| **总计** | **68 / 100** | **未满足重点舰型、穿模和战斗动作必要条件** |

## 建议回归顺序

先在相同版本服务器上运行 `node output/playwright/v1/models/audit.mjs`。再分别追加参数 `controls`、`geometry`、`more`、`battlecheck`。用 `node output/playwright/v1/models/count.mjs` 复算 v1 内部一致性。该脚本内的副炮、鱼雷管分支依据本版源代码编写，修订生成逻辑时需同步替换为对实际生成实例计数。回归前复制证据或改脚本输出目录，避免覆盖本轮记录。馆藏阅图脚本 `museum.mjs` 只用于当次视觉对照，通过标准输出返回页面截图。

下一轮优先复测 M1–M5，尤其是射界扫掠、停炮后的后续齐射和三艘损失舰事发前后两帧。再验收同级差异、推进器、展柜照明及原生 4K 表现。
