# 日德兰海战 3D 网页第二轮独立审查 · 舰船建模

**固定版 4fa76f4290d688c73001c7b037234137b119f724，84 / 100，未达到 95 分，建议修复后复审。** 十艘重点舰的主炮格局和烟囱辨识度较好。展览放大后仍可见装甲巡洋舰桅脚离开甲板、部分战巡舵系错误、驱逐舰单装炮采用封闭方盒。不倦号战损时还有一面军旗连着一截悬空的索具。

## 实机与证据范围

2026-12-30，使用项目内 Playwright 直接打开 [固定版本](http://127.0.0.1:1922/?inspect=1)。Windows 上 Headless Chrome 159.0.8154.113，ANGLE D3D11，RTX 4070 Laptop。主场景 1920 × 1080、像素比 1。档案模型 1920 × 1080、像素比 1.5。页面首轮就绪约 4 秒。没有改写模型、材质、航迹和弹道。批量切舰、切时及高倍近摄用了页面自带的检查接口，常用按钮、档案角度、鼠标旋转缩放、进度条拖动均另行通过浏览器操作。

- [首屏](../../output/playwright/v2/models/start.jpg)、[狮号档案](../../output/playwright/v2/models/start-inspect.jpg)、[英国舰三视图](../../output/playwright/v2/models/uk.jpg)、[德国舰三视图](../../output/playwright/v2/models/de.jpg)、[驱逐舰与鱼雷艇三视图](../../output/playwright/v2/models/dd.jpg)。[33 舰明细](../../output/playwright/v2/models/ships.json)对应每舰三张原始截图，文件名为舰艇 ID 加 -side、-top、-three。十艘重点舰均纳入。
- [全舰清点](../../output/playwright/v2/models/inventory.json)对固定版 250 个参战舰条目逐舰构造最近级模型，主炮管数和烟囱数与项目舰级表 250 / 250 相符。此为内部一致性检查，不能推断全部舰艇都已获外部史料证实。
- [运行与控件记录](../../output/playwright/v2/models/watch.json)、[图层对照](../../output/playwright/v2/models/overlays.jpg)、[炮管净空测试](../../output/playwright/v2/models/gunray.json)、[舵系测量](../../output/playwright/v2/models/detail.json)、[桅脚测量](../../output/playwright/v2/models/feet.json)。取时均按 GMT，5 月 31 日零点为 0 秒。提供的复现链接以本地固定版服务器继续运行为前提。

## 必修问题

### 高 · M1　8 艘装甲巡洋舰前桅斜撑悬空

在舰艇档案检索防御号，三维视图放大约 6 倍，看艏楼断阶和第一烟囱之间。[防御号](../../output/playwright/v2/models/defence-leg.jpg)、[汉普郡号](../../output/playwright/v2/models/hampshire-leg.jpg)清楚可见两根斜撑下端都在空中。[黑王子号](../../output/playwright/v2/models/blackprince-leg.jpg)、[勇士号](../../output/playwright/v2/models/warrior-leg.jpg)的斜撑还会落到翼炮附近。其余受影响舰为爱丁堡公爵、弥诺陶洛斯、科克伦和香农。

src/models/superstructure.mjs 第 168、182 行将桅柱和两根斜撑基点设在同一标高。防御号的桅柱在艏楼上，斜撑脚位 x = 23.919 m、z = ±4.070 m 已在断阶后，起点仍高 7.74 m。向下对固定舰体网格投射，甲板实高 5.128 m。8 艘 16 个脚位的中心距固定甲板 2.61 至 2.62 m。该值未计入独立转动的翼炮塔，不能当作所有脚位到第一处可见实体的距离。

优先依舰别与改装日期复核 1916 年前桅是否已有斜撑。保留斜撑的舰应给实际支承点设置基座，依据该脚位的甲板高度落脚，并检查翼炮全射界。避免直接向下拉长到炮塔内部。[战前防御号照片 IWM Q42620](https://commons.wikimedia.org/wiki/File:HMS_Defence_Q42620_(cropped).jpg)可作杆桅与舷侧布置参照，不能单独证明参战日的改装状态。

### 高 · M2　重点战巡水下舵系与实舰不符

在档案三维视图向下绕到水线以下，放大舰艉螺旋桨后方。src/models/propulsion.mjs 第 45 行以国籍、口径等粗分舵数，所有双舵的 x 值相同。

| 舰型 | 实机证据 | 史料对照与处理 |
|---|---|---|
| 无敌级、不倦级 | [无敌](../../output/playwright/v2/models/invincible-stern.jpg)和[不倦](../../output/playwright/v2/models/indefatigable-stern.jpg)均有四桨一中舵，整个舵组仅跨 z = ±0.318 m | [Sea Your History 的无敌级资料](https://seayourhistory.org.uk/content/view/837/1070/1/5/)与[不倦级舰史](https://www.benjidog.co.uk/battleships/HMS%20Indefatigable.php)分别载明双舵。依各级艉部图纸配置两舵，勿以主炮口径判断。 |
| 德弗林格级、塞德利茨 | [德弗林格](../../output/playwright/v2/models/derfflinger-stern.jpg)、[吕措夫](../../output/playwright/v2/models/lutzow-stern.jpg)、[塞德利茨](../../output/playwright/v2/models/seydlitz-stern.jpg)均为横向并列双舵，前两舰两舵轴线横向间距约 5.89 m | [德弗林格级技术资料](https://www.sms-navy.com/bc/sms_bc_derfflinger.htm)和[塞德利茨技术资料](https://www.sms-navy.com/bc/sms_bc_seydlitz.htm)记载前后串列。两站应设在中线上。精确站距与舵面积需另寻线图，二手舰型表不足以确定细节。 |

改成逐级舵位表，独立记录舵数、中心线偏移、前后位置与尺寸置信度。无敌号断裂后舰艉出水，舵系也会进入战役镜头。

### 高 · M3　驱逐舰火炮形制与装甲巡洋舰翼炮布置失真

- [鲨鱼号中炮近照](../../output/playwright/v2/models/shark-gun.jpg)、[绕到炮尾](../../output/playwright/v2/models/shark-rotate.jpg)、[昂斯洛号](../../output/playwright/v2/models/onslow-gun.jpg)可见封顶封背的方盒，下接粗柱，缺炮尾、摇架、操作空间。src/models/gunnery.mjs 第 85 行起的轻炮分支封闭全部侧面和顶板。[格林尼治一战驱逐舰 4 英寸炮习作](https://www.rmg.co.uk/collections/objects/rmgc-object-117617)说明 K、L、M 等级常用 QF Mk IV、P IX 炮架。[鲨鱼号逐舰记录](https://www.jutland1916.com/ship/shark/)确认该舰使用这种配置。[NavWeaps 的实炮照片及炮架资料](https://www.navweaps.com/Weapons/WNBR_4-40_mk4.php)可用于复原。建议先制作开放炮尾的基本炮架、耳轴、炮闩、炮盾与瞄准件，依炮位和证据选装盾板。德方鱼雷艇须另核炮型。
- [防御号俯视](../../output/playwright/v2/models/defence-top.jpg)和[副炮近照](../../output/playwright/v2/models/defence-secondary.jpg)显示十门 190 mm 炮被简化成甲板内侧的固定小圆柱，有的紧贴烟囱围壁或被艇架挡住。src/models/batteries.mjs 第 159 行统一取半宽的 35.7%，五对炮轴均为 z = ±4.052 m，而该型半宽 11.35 m。固定件有十个，独立可动副炮为零。[防御号战史](https://www.jutland1916.com/ships-stories/hms-defence/)、[舰史资料](https://www.historyofwar.org/articles/weapons_HMS_Defence.html)与上列 IWM 照片均支持每舷五座独立翼炮。应按实图移至舷侧、复原单装炮塔及炮座，并安排艇架和炮口回转净空。此项同样影响另外两艘本级舰。

### 高 · M4　不倦号舰艉断开后，旗和半段索具悬在舰外

[16:02:20.61 单舰跟随](http://127.0.0.1:1922/?t=57740.61&view=follow&ship=indefatigable)可复现。[原始截图右侧](../../output/playwright/v2/models/indefatigable-second.jpg)约在像素 (1509, 545) 可见旗布与短索，支承桅仍在主舰体上。早一些的[导演镜头](../../output/playwright/v2/models/indefatigable-blast.jpg)从另一侧也可见。

data/colours.mjs 将旗位设在后桅之后，后桅 x = −45.65 m，旗根约 −60.30 m。src/sim/damage.mjs 断面 x = −56.64 m，恰在两者之间。src/scene/steel.mjs 按顶点所在位置切分，不能保证整组附属件随支点移动。建议对旗与索具按所属桅设置段号，断裂后失去支承的索具应坠落或整体隐藏。回归应在时间轴前后往返，并查看两个舷侧。

### 中 · M5　同级舰差异覆盖面和近看材质仍有限

[舰队几何分组](../../output/playwright/v2/models/inventory.json)对舰身、炮塔、炮管、副炮、鱼雷管的顶点位置和索引，以及主炮静置位置计算摘要。共 101 组，57 艘单独成组，另 193 艘分入 44 组。14 艘战巡各有差别。普通驱逐舰 73 艘只有 6 组，鱼雷艇 61 艘只有 15 组，M 级 37 艘共用一组，Acasta 级 16 艘共用一组。摘要不含纹理、旗面颜色和所有运行时姿态。共用同级基础网格本身合理，这个指标只衡量几何区分度。应按可证实的造船厂差别、烟囱形状、桥楼、救生艇和改装日期优先细分重要舰，资料不足时在档案标注同级推演。

src/models/hull.mjs 第 8 行起采用五组水线半宽曲线，多数舰差别来自主尺度、干舷、艏楼断阶和局部修形。[狮号](../../output/playwright/v2/models/lion-details.jpg)和[德弗林格号](../../output/playwright/v2/models/derfflinger-details.jpg)能看到炮塔接缝、铆接、瞄准罩、索具、探照灯、锚具和扶梯。放大后壁板、烟囱与炮罩漆面变化小，细索在静帧中呈断点，德方部分舰艇中部空艇架较显眼。建议先补重点舰的线型站表、舱口和通风件，按海战前已撤艇或仍携艇标明证据，避免无依据加艇。为缆索和细杆增加随屏幕像素宽度变化的抗锯齿处理。

## 十艘重点舰实测

以下长宽取自页面舰型数据，炮位从档案实机组三维轴心量取，按艏端起算占全长的百分比列示，保留一位小数。该值用于定位复核，未将识别图当作等比例施工图。视图见[英舰合页](../../output/playwright/v2/models/uk.jpg)及[德舰合页](../../output/playwright/v2/models/de.jpg)。各舰长、宽单位为米，炮口径单位为毫米。

| 舰名 | 长 × 宽 | 主炮、烟囱 | 由艏至艉的炮位 % | 实机与史料比对 |
|---|---|---|---|---|
| 铁公爵 | 189.8 × 27.4 | 5 双联 343，2 囱 | 23.9 / 31.2 / 57.8 / 74.3 / 81.8 | 中线五塔、第二烟囱后的 Q 位、前后背负式、12 个副炮节点可辨。[RMG 艏楼甲板图](https://www.rmg.co.uk/collections/objects/rmgc-object-58653)及 1914 年 [舰照](../../public/history/ironduke.png)支持总体排布。 |
| 狮 | 213.4 × 27.0 | 4 双联 343，3 囱 | 22.1 / 28.1 / 54.2 / 82.9 | Q 位在二、三烟囱之间，舷侧有收起的防雷网和斜撑。可对照 [RMG 下甲板图](https://www.rmg.co.uk/collections/objects/rmgc-object-59803)、[战时习作](https://www.rmg.co.uk/collections/objects/rmgc-object-116756)和[狮号照片](../../public/history/lion.jpg)。 |
| 玛丽女王 | 213.4 × 27.2 | 4 双联 343，3 囱 | 22.1 / 28.1 / 54.4 / 83.1 | [防护布置图](https://www.rmg.co.uk/collections/objects/rmgc-object-573568)可辨首尾炮间距及 Q 位。和狮号的后烟囱横截面、艇架有差异。仅凭防护图不能确认桥楼每一层细节。 |
| 无敌 | 172.8 × 23.9 | 4 双联 305，3 囱 | 23.9 / 50.0 / 54.6 / 76.3 | P 在左舷稍前、Q 在右舷稍后，两者相差 7.95 m，二烟囱位于两者之前。比对 [RMG 上甲板竣工图](https://www.rmg.co.uk/collections/objects/rmgc-object-58599)及[模型翼炮](../../output/playwright/v2/models/invincible-wing.jpg)。舵系见 M2。 |
| 不倦 | 179.8 × 24.4 | 4 双联 305，3 囱 | 18.6 / 45.5 / 59.0 / 81.9 | P、Q 纵向相差 24.26 m，二烟囱在其间。见 [RMG 艇甲板和舰桥图](https://www.rmg.co.uk/collections/objects/rmgc-object-58341)、[舷侧图](https://www.rmg.co.uk/collections/objects/rmgc-object-58334)和[模型翼炮](../../output/playwright/v2/models/indefatigable-wing.jpg)。舵、断裂见 M2 和 M4。 |
| 厌战 | 196.2 × 27.6 | 4 双联 381，2 囱 | 23.3 / 30.8 / 73.7 / 81.2 | 舷侧各六门和上层各一门合计 14 门可动副炮。[厌战前桅](../../output/playwright/v2/models/warspite-yard.jpg)较[巴勒姆](../../output/playwright/v2/models/barham-yard.jpg)少一道下横桁，符合 [RMG 识别说明](https://www.rmg.co.uk/collections/objects/rmgc-object-114227)。后烟囱侧下方的小舱可在[战损照](https://www.rmg.co.uk/collections/objects/rmgc-object-35192)找到参照。 |
| 吕措夫 | 210.4 × 29.0 | 4 双联 305，2 囱 | 23.8 / 29.9 / 65.2 / 76.7 | 有 14 门 150 副炮、轻杆桅、连续升高甲板。见[实舰侧影](../../public/history/lutzow.jpg)。舵系见 M2。 |
| 德弗林格 | 210.4 × 29.0 | 4 双联 305，2 囱 | 23.6 / 29.8 / 65.0 / 76.8 | 副炮减为 12 门。未沿用[1918 至 1919 年照片](../../public/history/derfflinger.png)中的改装三脚桅，档案说明了时间差。[同级技术资料](https://www.sms-navy.com/bc/sms_bc_derfflinger.htm)可供对照。舵系见 M2。 |
| 塞德利茨 | 200.6 × 28.5 | 5 双联 280，2 囱 | 25.2 / 45.8 / 58.7 / 72.6 / 78.9 | 首炮与艉炮间有两座错列翼炮，三层甲板和两侧艇吊可辨。[同期外形参考](../../public/history/seydlitz.jpg)与[技术资料](https://www.sms-navy.com/bc/sms_bc_seydlitz.htm)。舵系见 M2。 |
| 腓特烈大帝 | 172.4 × 29.0 | 5 双联 305，2 囱 | 19.7 / 45.8 / 55.3 / 70.8 / 79.3 | 交错翼炮、三轴和前后错置艇吊可辨。[舰照](../../public/history/friedrichdergrosse.jpg)支持轮廓和吊杆位置。与皇帝号近看差别小，未确认照片时间及两舰所有战时改装差别。 |

## 战斗、控制与性能

1. [首屏](../../output/playwright/v2/models/opening.jpg)停在 15:48:04.245，狮号齐射时视线方位 54.67°，相机到吕措夫号方位 53.84°，偏差约 0.83°。鼠标从 (910, 537) 拖到 (1120, 594)，[镜头环绕](../../output/playwright/v2/models/drag.jpg)后仍为导演模式、对象仍为狮号。只验证了这一组开火方向，未逐炮次检查。
2. 浏览器实点九种视角及恢复导演、战略和战术地图、缩放复位、真实比例和战术增强、全部 20 个图层及重置、播放暂停、上一下一事件、±15 秒、倍率、指定时间、事件 38、章节与序章、史料页签、战舰档案六页签、照片、标尺、纯净和全屏、说明、字幕与解说切换、统计与慢放开关、四档和自动画质、四个音量控制。见[视角截图](../../output/playwright/v2/models/modes.jpg)、[战位及队列](../../output/playwright/v2/models/extra.jpg)、[舰型页](../../output/playwright/v2/models/folio-design.jpg)、[火控页](../../output/playwright/v2/models/folio-battery.jpg)。无未捕获错误、请求失败或操作超时。没有逐舰验证所有档案内外链和所有军官分支。
3. 时间轴从 23% 拖到 55%、81% 再回 23%，采样为 66750.81、84443.48、56880 秒。日历输入 15:48:04 返回狮号。玛丽女王在 59161.24 秒、59194 秒与再次 59161.24 秒之间切换，返回时坐标、航向、倾斜、状态、视线和各级模型数量相同。两张 JPEG 文件摘要不同，未宣称逐像素一致。[首次](../../output/playwright/v2/models/queenmary-blast.jpg)与[返回](../../output/playwright/v2/models/queenmary-back.jpg)可对照。
4. [炮击及两舰损失序列](../../output/playwright/v2/models/losses.jpg)见狮号 Q 炮塔中弹、不倦号艉部受创、玛丽女王前部爆炸与倾斜。[无敌号与夜战序列](../../output/playwright/v2/models/losses2.jpg)见无敌号断成两段，黑王子夜战、波美拉尼亚号爆炸及黎明。白昼、转向、夜战、断裂片段均实际播放，另按时点切换查看各阶段。火球大面积遮住船体，近看少见被掀开的甲板或断口骨架。夜间军舰轮廓较难读。
5. 15:48:06 狮号[开炮弹线](../../output/playwright/v2/models/shell-on.jpg)和[关炮弹线](../../output/playwright/v2/models/shell-off.jpg)，19:25:18 G41 [开雷迹](../../output/playwright/v2/models/fish-on.jpg)和[关雷迹](../../output/playwright/v2/models/fish-off.jpg)均验证。关雷迹后仍有四枚在水中，物理尾流仍可见。抽检左文英德标识及增强模式远舰标签，未穷举所有事件文本和字体下限。
6. [炮管射线测试](../../output/playwright/v2/models/gunray.mjs)覆盖上述十艘和鲨鱼、昂斯洛、内斯特、G41、防御。102 个静置炮管、2,583 次模拟发射、32,106 个轴姿态中间样本，炮管露出部分的中心射线与本舰固定 LOD0 网格相交次数为零。以炮耳前方 0.354 倍炮室深度为射线起检点，到炮口为止。未测炮管外径、相邻活动炮塔、炮塔扫过立体、舰间全程碰撞和断裂着色器变形。
7. 自动画质实际为高档、分辨率系数 1。通过 requestAnimationFrame 采集下表，时间包含绘制过程，不含截图保存。随镜头变化实测 LOD0 至 3 均出现。首屏 41 个可见对象，91 次绘制，496,853 三角形。无敌断裂时一帧 107 个可见对象。没有逐帧按地平线或雾距复核剔除正确性。

| 片段 | 采集秒数 | 平均 FPS | 帧时 P95，毫秒 |
|---|---:|---:|---:|
| 开场白昼 | 4.85 | 115.4 | 14.0 |
| 重炮齐射 | 2.70 | 94.3 | 14.0 |
| 玛丽女王爆炸起始 | 2.70 | 84.0 | 20.8 |
| 厌战转向俯瞰 | 2.71 | 116.5 | 13.9 |
| 黑王子夜战 | 2.71 | 106.8 | 14.0 |
| 无敌断裂跟随 | 2.71 | 98.0 | 14.0 |

录得六个解码音频缓冲区，AudioContext 为 running，白昼段同时活动音源峰值 12。四路滑块操作后数值为 46、70、74、1。未在实体扬声器或耳机上试听，无法据此确认声像、音色、声延迟、中文朗读或配乐质量。未做 2K、4K、弱显卡、长时间热稳定性或全战役连续播放测试。

## 本轮独立评分

| 项目 | 得分 | 判断依据 |
|---|---:|---|
| 历史准确性与资料可靠性 | 21.5 / 25 | 能对照原始图纸和照片，部分图注明改装年代。水下舵系、轻炮和装甲巡洋舰细节仍有问题。未独立复算完整航迹与战史。 |
| 舰艇建模精度 | 11 / 15 | 重点舰主炮和烟囱配置有辨识度。M1 至 M5 影响独立展陈与近距镜头。 |
| 战役完整性与战术逻辑 | 13.5 / 15 | 序章、向南、转向、展开、雷击、夜战、黎明及战史页可达。抽样未覆盖逐事件因果和全部转向半径。 |
| 海洋、光影及环境质量 | 8.5 / 10 | 有日暮色温、雾、火光反射和尾流差异。近处水面与舰漆局部均质，夜景中暗部辨识有限。 |
| 战斗动画与物理表现 | 8.5 / 10 | 炮位净空和两类轨迹开关实测良好，三艘战巡损失方式不同。不倦号旗索脱节，断裂内构不够完整。 |
| 电影镜头与叙事表现 | 8.5 / 10 | 狮号镜头对准目标、支持环绕，近中远景可切换。部分烟火覆盖受损位置，未逐镜确认导演顺序。 |
| 网页设计及交互体验 | 4.5 / 5 | 主要操作、放大、标尺与时点恢复可用。多舰增强标记仍显拥挤。 |
| 音效与沉浸感 | 3.5 / 5 | 仅按播放状态、通道和音源活动暂评，听感未验。 |
| 性能与稳定性 | 4.5 / 5 | 六组短测均值超过 60 FPS，爆炸片段 P95 超过 16.7 ms，缺长测及高分辨率验证。 |
| **合计** | **84 / 100** | **M1 至 M4 应修复并由新上下文复审。** |

复现脚本均在 [证据目录](../../output/playwright/v2/models/) 下。固定版服务器可用时，在项目根目录运行 node output/playwright/v2/models/watch.mjs。依次运行同目录的 ships.mjs、detail.mjs、legs.mjs、overlay.mjs 可生成截图。inventory.mjs、feet.mjs、gunray.mjs 分别清点模型、测量桅脚和抽检炮管。fixed.mjs 对所依赖且已变更的项目模块从 4fa76f4 读取原文，供本轮复现。复审新版本时须同步更新版本与服务地址。
