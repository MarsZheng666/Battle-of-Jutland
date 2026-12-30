# 日德兰海战 v2 独立审查 · 界面与交互

**版本 4fa76f4，2026-12-30，综合观察分 85.7 / 100，网页设计及交互体验 4.0 / 5。建议修复后复审，当前未达到 95 分。**

最好的体验来自在同一时刻来回查看战场、海图、舰艇和史料。例如 15:48:04，镜头方位显示 055°，点狮号可查射向、仰角、弹药和资料来源，再定位到吕措夫号。信息层次清楚，档案没有挤占常规观影视野。最值得先改的是章节时间自相矛盾，以及小屏幕上几个重要读数和点击目标相互遮挡。首屏直接进入第四章，对想完整观看的人，序章入口还不够明确。

## 方法与证据

在 Windows 上用项目内 Playwright 启动无头 Chrome 159.0.8154.113，实际打开 [固定版本](http://127.0.0.1:1922/?inspect=1)。WebGL 2 识别为 NVIDIA GeForce RTX 4070 Laptop GPU，ANGLE D3D11。通过界面点击、滑动、键盘、日期输入和真实渲染截图验证，使用 inspect 只读数据核对画面、计时和状态。音量验证另接浏览器 AnalyserNode 测信号。桌面像素比 1，触控仿真像素比 2。

- [首屏](../../output/playwright/v2/ux/home.jpg) · [播放与时间跳转记录](../../output/playwright/v2/ux/battle.json) · [屏幕尺寸与边界检测](../../output/playwright/v2/ux/screen.json) · [触摸操作](../../output/playwright/v2/ux/mobile.json) · [交互记录](../../output/playwright/v2/ux/controls.json) · [档案检查](../../output/playwright/v2/ux/archive.json) · [音频、键盘及降级检查](../../output/playwright/v2/ux/diagnostic.json)。
- 用 Home 回到序章，按下一事件走完 0–220 共 221 个独立时点，每次等待渲染状态切换，保存 [逐事件记录](../../output/playwright/v2/ux/cases.json)。另在开场、爆炸、转向、黄昏及夜战等处实际连续播放。全程导览约 68 分钟，未完整连续看完。未用手机实机、Safari、Firefox、读屏软件、独占显卡环境或实体 4K 展屏验证。
- 图像与文本均来自本次测试。脚本在 [证据目录](../../output/playwright/v2/ux/) 内，服务启动后从项目根目录按需运行 `node output/playwright/v2/ux/文件名.mjs`。入口为 opening、screen、battle、controls、archive、mobile、narration、diagnostic、repeat4k，共用 common.mjs。重跑会刷新相应证据。截图文件名由日志 token 对应，时刻统一 GMT。

## 优先修复

| 严重性 | 位置与复现 | 实际现象与证据 | 建议及复验要求 |
|---|---|---|---|
| 高，叙事一致性 | 第三章首段，依次选 [15:10](../../output/playwright/v2/ux/chapter-20.jpg) → [15:20](../../output/playwright/v2/ux/chapter-21.jpg) → [15:22](../../output/playwright/v2/ux/chapter-22.jpg)，或从 ?event=20 连按两次下一事件 | 从第三章退回第二章再返第三章。15:20 左上写“第二章 14:20 — 15:10”。221 个时点中只有第 21 项逾越所属章节范围，见 [chapter-structure](../../output/playwright/v2/ux/battle.json)。 | 复核“云隙中的三艘巡洋舰”的归章。保留事件时间，确保章节单调且开始时间 ≤ 事件时间 < 下章开始时间，终章单独处理。 |
| 高，局限于窄横屏 | 568×320 进入首屏，再点海图 | 舰名盖过标题，文字落入操作行与时间轴。吕措夫号、狮号、事件详解三处控件中心被其他元素截获。[首屏](../../output/playwright/v2/ux/s568-320.jpg) · [海图](../../output/playwright/v2/ux/m568.jpg) · [触控复现](../../output/playwright/v2/ux/touch-map-568.jpg) | `adapt.css` 213、238、252、259 行横屏规则以 600px 为门槛。将低高度布局延伸至更窄横屏，压缩标题、缩短舰名卡或收起解说正文，保留可点的详解入口。复验 568×320 与 [667×375](../../output/playwright/v2/ux/s667-375.jpg)。 |
| 中，常见手机尺寸 | 开场点击战术海图，375×667、390×844、414×896 或 430×932 | 比例尺横穿左下角舰名。390×844 时舰卡 y=627–665，标尺 y=649。360×640 又落进视角按钮区。[390](../../output/playwright/v2/ux/m390.jpg) · [375](../../output/playwright/v2/ux/touch-map-375.jpg) · [360](../../output/playwright/v2/ux/touch-map-360.jpg) · [430](../../output/playwright/v2/ux/touch-map-430.jpg) | `chart.mjs` 186 行按画布高度减固定值。以实际舰卡上沿和安全区确定比例尺位置，再把该矩形交给标签避让。 |
| 中，用户打开相关图层时发生 | 开启战术命令，再选“观看设置 → 底部字幕”。另在第 2 时点开启命令并保留解说面板 | 390×844 时命令条遮住字幕末行，320–430 宽均复现。长解说在 1024×600 与 320×568 时，命令条还会遮挡“事件详解”。[触屏](../../output/playwright/v2/ux/touch-subtitles-orders-film.jpg) · [字幕](../../output/playwright/v2/ux/subs-orders-390.jpg) · [窄窗口](../../output/playwright/v2/ux/long-1024-600.jpg) · [小屏](../../output/playwright/v2/ux/long-320-568.jpg) | `adapt.css` 153、250 行两块内容底边只差 10px。改为同一容器按实高上下排布。空间不足时让命令折成可展开按钮。 |
| 中，信息层级 | 1920×1080 选择“战术增强”，另试 375×667、667×375 的战术海图 | [桌面增强](../../output/playwright/v2/ux/enhanced.jpg) 中“法兰克福号”进入解说区末尾，射线穿过详解行。小屏焦点仍有圆圈与底部舰卡，但 375、667、320 样本没有邻近焦点的舰名，见 [screen.json](../../output/playwright/v2/ux/screen.json) 的 hasFocus 和 [667 横屏](../../output/playwright/v2/ux/touch-map-667.jpg)。 | `chart.mjs` 418 行附近用固定占位估算解说和工具区。改为按实际外接框保留空白，先为焦点尝试短标签和引线，再放置次要舰名。碰撞记录按矩形计算，部分仅擦边，不能将所有碰撞都算成遮字。 |
| 中，键盘操作 | 聚焦观看设置、视角或倍速，用 Enter 展开后按 Tab | 当前焦点依次落到纯净观赏、真实比例或时间轴，弹出菜单仍开着。继续按 Tab 才可能进入菜单。[设置](../../output/playwright/v2/ux/keyboard-settings.jpg) · [视角](../../output/playwright/v2/ux/keyboard-view.jpg) · [倍速](../../output/playwright/v2/ux/keyboard-speed.jpg) · [焦点记录](../../output/playwright/v2/ux/diagnostic.json) | 键盘打开时将焦点移至已选项或首项，Esc 后还给触发按钮。保留现有档案对话框焦点回环与返回行为。 |
| 中，指挥官情报边界 | 暂停 16:26:05 后切指挥官，检查时间轴可访问名称附带的值，再前进 15 秒并退出 | 刚进入指挥官时 `aria-valuetext` 仍含“玛丽女王号爆炸”。前进后消失，退出后仍缺事件。可见海图与弹窗有正确的情报限制。[narration.json](../../output/playwright/v2/ux/narration.json) 的 normal、command、command-seek、exit-command · [受限弹窗](../../output/playwright/v2/ux/limited-access.jpg) | `timeline.mjs` 108–111 行更新条件只看秒数。把模式、事件编号加入缓存键，切换时立即同步无障碍值。 |
| 低，时间轴与首次观看 | 820×1180、1152×864；从开场寻找序章；查看跨日章节 | [820 宽](../../output/playwright/v2/ux/s820-1180.jpg) 的 5.30 与 14:00、17:00 与 18:00 粘连。1152 宽末端 12:00 与前一刻度发生矩形交叠。第一章 19:00–14:20、夜战 21:58–02:39 未写次日。用户需要展开[战役章节](../../output/playwright/v2/ux/chapters.jpg)才容易发现从序章播放。 | 按标尺实际宽度和字宽依次放置重要刻度，跨日标注“次日”。首次进入时可在播放按钮附近提供轻量的“从序章开始 · 约 68 分钟”入口。 |

## 六项追加需求与核心操作

1. **档案更详细。** 先在播放中开档案，时间暂停，关闭恢复。按国别筛出英方 151 艘、德方 99 艘。叠加德国战巡及本役损失筛选为 1 艘。英文、中文、舰长、船厂和有无变音符搜索均有结果。逐项打开十艘重点舰和商船、飞艇、水上飞机。玛丽女王号完成[侧视](../../output/playwright/v2/ux/queen-side.jpg)、[俯视](../../output/playwright/v2/ux/queen-top.jpg)、[拖动缩放](../../output/playwright/v2/ux/queen-rotate.jpg)、复位、照片放大、六项档案导航、[主炮与用弹](../../output/playwright/v2/ux/tab-battery.jpg)、[出处](../../output/playwright/v2/ux/tab-bibliography.jpg)。已沉舰可一键回到损失前 20 秒。[本舰影像 148 艘，同级参考 71 艘，缺本舰及同级影像 31 艘](../../output/playwright/v2/ux/archive.json)，例如 [G39](../../output/playwright/v2/ux/missing-photo.jpg)。影像含明信片，不能都计为历史照片。优先为缺图艇补足经核实的本舰图，继续标明同级、年份和素材类型。
2. **拖动锁舰。** 开场由 (960,585) 拖至 (1240,510)，状态保持 director，锁定 lion。[拖动](../../output/playwright/v2/ux/orbit.jpg)与[缩放](../../output/playwright/v2/ux/orbit-zoom.jpg)后可点[恢复导演](../../output/playwright/v2/ux/orbit-reset.jpg)。播放中拖动后约 1.5 秒仍锁定，约 5.4 秒已自动恢复。触控滑动也锁定狮号，点顶部战役复现复位。
3. **开火朝向。** 开场渲染视线与目标水平方位相差约 0.83°，20:20:00 约 0.30°，22:05:23 约 1.72°，22:20:08 约 1.50°，取自 [battle.json](../../output/playwright/v2/ux/battle.json) 中 shot 的 head 和 targetBearing。以镜头到当前目标的平面角计算。抽样支持面向目标，地平线上的雾仍会使目标难辨。没有逐炮逐帧验证。
4. **轨迹独立开关。** 19:20:30 在战术海图逐一开关。实际绘制的鱼雷、炮弹轨迹依次为 [2、10](../../output/playwright/v2/ux/tracks-11.jpg)、[0、10](../../output/playwright/v2/ux/tracks-01.jpg)、[0、0](../../output/playwright/v2/ux/tracks-00.jpg)、[2、0](../../output/playwright/v2/ux/tracks-10.jpg)，再全开恢复。全部 20 个图层开关的选中状态均实测改变并可重置。未确认每一图层在全部战斗阶段的内容。
5. **标签大小。** 开场战术增强模式 1920 宽实测主舰名与远舰名范围 14–17 CSS px，3840 宽 16–19 px。390 宽战术海图 13–16 px。问题主要是避让与焦点遗漏。另有触摸目标偏小，390 宽顶部四个导航图标的按钮宽 23px，1024 宽的四个前后操作按钮宽 21px。建议扩大实际热区，保留细小的仪器图形。
6. **英德标记。** 逐事件记录中左侧正文有 430 处标记，其中英 253、德 176、丹 1。抽查 [B109 与舍尔](../../output/playwright/v2/ux/narrative-15.jpg)、[贝蒂与杰利科](../../output/playwright/v2/ux/narrative-41.jpg)、[德弗林格与巨人](../../output/playwright/v2/ux/narrative-76.jpg)。开场可点文内吕措夫号，档案可点[贝蒂](../../output/playwright/v2/ux/beatty.jpg)进入相应[指挥官视角](../../output/playwright/v2/ux/beatty-command.jpg)。未发现明确舰名漏标。记录内 missing 是匹配普通词的候选项，含“前卫”“命令”等，不能当作漏标数量。

另外验证了导览及 0.25、0.5、1、5、15、30、60、120、300、600、1800 倍选项，四档画质和自动档、画面统计、事件时间、手动慢放开关、音量、静音、全屏、纯净模式、字幕、操作指南、时间越界提示、上一与下一事件、前后 15 秒、章节和终章重播。选择各倍率已验证设置状态，未逐倍率核算整段播放时间。海图缩放、拖移、复位、四位指挥官及情报记录可用。舰体与地图标签均可点击。[史料说明](../../output/playwright/v2/ux/history-method.jpg)、[损失](../../output/playwright/v2/ux/history-losses.jpg)、[目录](../../output/playwright/v2/ux/history-sources.jpg)、[炮表对读](../../output/playwright/v2/ux/ranges.jpg)已打开，17 个本地数据下载链接均返回 HTTP 200 和非空内容，未逐条检验外站。

**往返恢复。** 在 16:26:05 记录玛丽女王号，拖至次日 00:55:05，反向拖至 15:48:00，再通过日期框回到 16:26:05。舰位、航速、航向、横摇、纵摇、升沉、损失条目、沉没标志、天气时段和镜头方位均一致。[去程](../../output/playwright/v2/ux/restore-before.jpg) · [返程](../../output/playwright/v2/ux/restore-after.jpg)。逐像素比较 JPEG 解码值，未出现差值大于 10 的 RGB 通道。隐藏的海图仍缓存上次绘制的标签和轨迹计数，未据此判定三维画面异常。播放时拖动松手可续播。未比对所有 250 艘在全时段的状态。

## 播放性能与声音

同一浏览器配置，每个分辨率单独启动新进程，自动画质、1×、统计开启，从狮号开场实播。前约 2.4 秒与后约 6.2 秒分别采集浏览器动画帧回调。P95 是后段帧间隔的第 95 百分位。渲染尺寸取采样结束后主三维画布的实际缓冲区。测试时机器可能有其他 GPU 负载，回调频率不等同实体屏幕呈现帧率。

| 视口与原始记录 | 前段 FPS | 后段 FPS | 后段 P95 | 结束时画布 |
|---|---:|---:|---:|---:|
| [1920×1080](../../output/playwright/v2/ux/benchmark-1920.json) | 51.0 | 67.1 | 24.3 ms | 1833×1031 |
| [2560×1440](../../output/playwright/v2/ux/benchmark-2560.json) | 41.4 | 50.7 | 36.8 ms | 1913×1076 |
| [3840×2160](../../output/playwright/v2/ux/benchmark-3840.json) | 14.8 | 33.7 | 67.5 ms | 2655×1493 |

[4K 再测](../../output/playwright/v2/ux/repeat4k.json)另启进程，约 21 秒平均 58.7 FPS。五段等时窗口分别为 45.2、57.5、70.0、73.2、47.6 FPS，末尾画布 3052×1717，最后一窗最长间隔 262 ms。另一次 1080p 导览开场约 112 FPS，1600×900 爆炸样本约 97.5 FPS。波动对测量影响明显，**无法确认持续 60 FPS**。建议在受控负载下复测 4K 画质切换、首次特效和镜头交接的长帧，优化首次编译和自动档切换。所有本轮日志无页面异常、控制台警告、错误或请求失败。显式 chartOnly 降级后可继续[海图播放](../../output/playwright/v2/ux/fallback-play.jpg)，[档案](../../output/playwright/v2/ux/fallback-ship.jpg)保留轮廓和图像。未模拟真实显卡中断。

[四路音量](../../output/playwright/v2/ux/mix.jpg)可单独调节。开声后六个本地音频缓冲区就绪，检测到系统普通话语音 Microsoft Huihui。15:48:00 起约 6.7 秒的 71 个音频采样点中，配乐、环境、战斗总线的最高窗口 RMS 分别约 0.0099、0.0374、0.1518，战斗源计数达到 7，暂停后 600ms 输出峰值约 0.00012。证明实际有混音信号，未通过扬声器核听空间定位、配乐审美、语音质量和专业旁白，也没有独立核验授权。

## 九项独立评分

各分项只依据本次可见表现、交互和本地数据交叉观察。历史、建模和音效分数的置信度低于交互分数。未查实内容不作通过声明。

| 项目 | 得分 / 权重 | 依据与保留意见 |
|---|---:|---|
| 历史准确性与资料可靠性 | 22.0 / 25 | 221 个事件均有校勘说明和引用，网页列 618 项资料，射程对读和推演标记可见。未逐条比对档案、原图、日志与时区。 |
| 舰艇建模精度 | 13.0 / 15 | 十艘重点舰均实际开档，甲板、主炮、舰桥、烟囱及索具可分辨，侧俯视可转动。局部材质较整齐，未按原始线图核尺寸或检查全部舰型。 |
| 战役完整性与战术逻辑 | 13.3 / 15 | 16 章全时点可达，[展开](../../output/playwright/v2/ux/deployment.jpg)、[回转](../../output/playwright/v2/ux/turn-one-map.jpg)、[鱼雷艇](../../output/playwright/v2/ux/flotilla.jpg)、[夜战](../../output/playwright/v2/ux/night-fire.jpg)、[拂晓](../../output/playwright/v2/ux/dawn.jpg)、[终章](../../output/playwright/v2/ux/end.jpg)连续可查。15:20 章节倒退，未验算全部射击与机动。 |
| 海洋、光影及环境质量 | 8.6 / 10 | [黄昏](../../output/playwright/v2/ux/sunset.jpg)、[暮光](../../output/playwright/v2/ux/twilight.jpg)与[夜间识别](../../output/playwright/v2/ux/night-encounter.jpg)区别明确，反光与火焰有响应。部分较近海面纹理重复，晨雾和远舰细节弱。 |
| 战斗动画与物理表现 | 8.4 / 10 | [命中](../../output/playwright/v2/ux/lion-hit.jpg)、[不倦号](../../output/playwright/v2/ux/indefatigable.jpg)、[玛丽女王号爆炸](../../output/playwright/v2/ux/explosion-moving.jpg)及[沉没](../../output/playwright/v2/ux/queen-sink.jpg)、[无敌号断裂](../../output/playwright/v2/ux/invincible-sink.jpg)画面有差异，火柱轮廓有相似感。未验证全舰碰撞、精确弹道和飞行时延。 |
| 电影镜头与叙事表现 | 8.8 / 10 | 九种视角均可切换，包括[俯瞰](../../output/playwright/v2/ux/camera-aerial.jpg)、[舰桥](../../output/playwright/v2/ux/camera-bridge.jpg)、[低机位](../../output/playwright/v2/ux/camera-sea.jpg)、[自由观察](../../output/playwright/v2/ux/free-move.jpg)。拖动与自动接管正常。开场跳入第四章，几次转向都侧重单舰，较难直接理解全线变化。 |
| 网页设计及交互体验 | 4.0 / 5 | 档案、证据与战场联动有用，色彩、衬线标题、分区和留白协调。章节误导、小屏遮挡、键盘弹窗和标签避让仍需修复。 |
| 音效与沉浸感 | 3.8 / 5 | 独立音量、声源和混音输出经测。空间定位、全事件声音、中文朗读质量未核听。 |
| 性能与稳定性 | 3.8 / 5 | 操作、往返、播放和降级均可用，无控制台错误。高分辨率帧率波动，4K 有超过 200 ms 的长帧。 |
| **合计** | **85.7 / 100** | **本角色独立观察，不能替代其他专业角色的验收。** |
