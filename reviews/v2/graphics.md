# 日德兰海战 v2 独立三维图形审查

**结论　86.0 / 100，未达到 95 分。** 开场有可信的空间尺度、冷暖对比和实弹运动。当前最影响观看的是首个重爆的可重复停顿、近景落水柱的透明折面，以及大型断舰入水时缺少相应的海面反应。建议先处理这三项，再评估是否达到电影级观感。

| 审查项 | 记录 |
|---|---|
| 对象 | 指定固定构建 `4fa76f4`，本机 `http://127.0.0.1:1922/`。按提交读取源码，未使用工作区当前版本替代。时刻均以 1916 年 5 月 31 日 00:00 GMT 为秒数原点。 |
| 环境 | Windows，Chrome 159.0.8154.113 无头模式，Playwright，ANGLE D3D11 硬件 WebGL 2，RTX 4070 Laptop，DPR 1。常规观察 1920×1080，另测 2560×1440、3840×2160、1920×1200、2520×1080、1280×960。 |
| 取证方式 | 实际播放、点击、拖动、键盘和滚轮操作。用 `?inspect=1` 精确定位，读相机、实例矩阵、粒子、动画、音频及帧时间。共 12 份浏览器日志、305 张原始截图，涉及 54 个事件。数据及脚本在 [证据目录](../../output/playwright/v2/graphics/)，见 [汇总](../../output/playwright/v2/graphics/summary.json)。 |
| 边界 | 图形角色的独立观察分。未逐页核验档案原件、逐舰测量 250 艘模型、核对全部航迹与命中、连续看完全部 221 个时点或测遍所有设备。音频检验到浏览器音频总线，无耳机主观听评、旁白质量或授权链复核。未作以上项目通过的结论。 |

## 九项评分

| 项目 | 分值 | 依据 |
|---|---:|---|
| 历史准确性与资料可靠性 | 23 / 25 | 核对了事件详解、史料目录与炮术对读。221 条事件、161 条战损、309 条交火、94 条鱼雷、24 条灯光记录均有引用且能在 618 项资料索引中解析。部分原表读数与推定目标的复原舰距相差数千米，见下文。 |
| 舰艇建模精度 | 13 / 15 | 十艘重点舰和驱逐舰涅斯托尔号的档案侧视、俯视、标尺实际可用。能辨识翼炮塔、同级舰个体说明、绳索、舰桥、螺旋桨和舵。近景主炮、甲板接缝与损伤后的部件表现仍有提升空间。 |
| 战役完整性与战术逻辑 | 13.5 / 15 | 从序章、接触、侦察、主力展开、回转、雷击、夜战到撤离和结尾均有可定位镜头。航向和雷迹可量测。部分阶段依赖推定目标与典型攻击，未验证全场逐舰避碰及每次战术判断。 |
| 海洋、光影及环境质量 | 8 / 10 | 中高档海面能看到波向、细浪、舰影、火光、雾与日照变化。低档有规则平铺，部分高速艇煤烟离散，暂停恢复后会短暂丢失波谱。 |
| 战斗动画与物理表现 | 7.5 / 10 | 实测独立后坐、抛物状弹道、禁用炮塔、转向、雷迹及多种断裂方式。喷流硬边、主力舰沉没缺乏局部白水和残骸运动，是主要扣分项。 |
| 电影镜头与叙事表现 | 9 / 10 | 导演跟拍开火主体时 329 次齐射的方向检查通过，拖动与回接正常。不倦号沉入海面后留在同一空镜，原速观看较长。 |
| 网页设计及交互体验 | 4.5 / 5 | 九视角、四指挥官、20 个图层和 12 档速度均操作过。时间轴恢复稳定。大规模交战的海图中，远舰名和射线挤在较窄区域，局部辨读仍费力。 |
| 音效与沉浸感 | 4 / 5 | 开启声音、四路调节、六种素材解码和战斗瞬态触发均有运行证据。音乐、环境、战斗三路实测有信号，语音渠道仅查到可用的合成音。 |
| 性能与稳定性 | 3.5 / 5 | 1080P 开场和探照灯片段平均超过 60 FPS。首爆明显停顿，2K、4K 自动质量下重爆未稳定达到目标。实测上下文中断能退回海图。 |
| **合计** | **86 / 100** | **关键镜头的效果与流畅度仍需修复。** |

## 按严重程度排列的问题

### 高 · G1　首次出现重爆时卡住约三分之二秒至接近一秒

用全新 Chrome 进程，1080P 高画质，1× 播放，从 `t=59159` 或 `66599` 跨过爆炸。退回同一秒再播。以首个体积烟柱出现前两帧到出现后三帧的六帧为窗口，读 `requestAnimationFrame` 最大间隔。

| 场景 | 第一次 | 同进程第二次 |
|---|---:|---:|
| 玛丽女王号，进程 1 | 874.6 ms | 27.8 ms |
| 玛丽女王号，进程 2，启用音频采样 | 659.8 ms | 41.6 ms |
| 无敌号，进程 3 | 708.4 ms | 34.7 ms |

[冷暖实测](../../output/playwright/v2/graphics/cold-digest.json) · [复现脚本](../../output/playwright/v2/graphics/cold.mjs)。三次首播的着色器程序数都由 12 增至 16。基础性能测试另一次得到 659.7 ms。上述窗口之外，复播也有两次约 361 ms 的长帧。共享电脑上存在其他负载，未用 GPU 追踪单独确定耗时归属。

建议从 `src/scene/renderer.mjs:95,115–122` 入手，加载时实际预绘一帧含体积烟、喷溅、粒子和镜面反射的代表场景，重置波谱和事件状态后再显示开场。对复播的长帧另查 GPU 占用、同步和内存分配。验收时用全新进程重复同一测试，保留原本的舰只及事件。

### 高 · G2　近景水柱出现透明尖角和规则圆环

[狮号 15:48:26 原图](../../output/playwright/v2/graphics/lion_26.jpg) 中左下水柱的外层像大块折叠的透明薄片。[G40 号 6 月 1 日 03:32:02](../../output/playwright/v2/graphics/others_99122.jpg) 中间数道喷流呈尖锥，涟漪近似同心亮环。可用 `?t=56906&clean=1` 与 `?t=99122&clean=1` 复现。四档均能看到此现象，见 [四档同帧](../../output/playwright/v2/graphics/controls-sheet-0.jpg)。

`src/scene/spray.mjs:42,93,133,158` 的喷流截面采用 8×13 分段，近景画质主要改变喷流数量。建议在近景按屏幕投影宽度增加截面分段，削弱表面连续透明面，用空间噪声拆散边界，并按喷流高度和寿命过渡为离散雾滴。让涟漪跟随波峰断续衰减，复测正面、低角度与掠过近机位的跨射。

### 高 · G3　大型断舰与水面接触过于平静

对比 [无敌号 18:30:34](../../output/playwright/v2/graphics/close-invincible-66634.jpg)、[玛丽女王号 16:26:42](../../output/playwright/v2/graphics/close-queenmary-59202.jpg) 与 [波美拉尼亚号翻覆](../../output/playwright/v2/graphics/pommern_29.jpg)。前两者在舰体大幅倾斜、甲板和上层建筑入水时，周围几乎只见原有波浪。水线处缺少局部泡沫和扰动，抬起的甲板仍很整齐。按 `?view=follow&ship=invincible&t=66634&clean=1` 复现。

[实测样本](../../output/playwright/v2/graphics/physics.json) 以半舰长加 30 米为半径，玛丽女王号 +13、23、34、42、48、56 秒和无敌号 +13、24、34、46、60、84 秒时，附近的喷流实例均为 0。波美拉尼亚号 +18、29、39 秒各有 25 个。从该计数只能判断喷流，其他泡沫另由截图判断。`src/scene/effects.mjs:85,266–283` 对普通舰艏浪按沉没进度停发，波美拉尼亚号另有入水事件。建议从断面和艏艉相对水面的浸没变化生成短程白水、卷起的泡沫和局部浪圈，随速度减弱。保留各舰不同的残骸姿态与不同爆炸间隔。

### 中 · G4　低档海面重复纹样明显，自动降档可触发

在 `t=59169.8` 暂停，比较 [低](../../output/playwright/v2/graphics/sea-q0.jpg)、[高](../../output/playwright/v2/graphics/sea-q2.jpg)、[极高](../../output/playwright/v2/graphics/sea-q3.jpg)。低档在玛丽女王号两侧形成成片斜交网纹，平铺节律超过自然波纹。[4K 自动降到低档](../../output/playwright/v2/graphics/perf-4k-auto.jpg) 也可见此现象。`src/scene/ocean.mjs:89–100` 在低档使用独立的纹理梯度路径。建议用旋转、错相和低频扰动打散平铺，或保留一层较低分辨率波谱。需在相同秒数及相同镜头下验收。

### 中 · G5　高速小舰的排烟断成等间隔烟团

[03:31:57 跟随 G40](../../output/playwright/v2/graphics/smoke-99117.jpg)、[03:32:02 导演](../../output/playwright/v2/graphics/others_99122.jpg)、[03:32:11 跟随](../../output/playwright/v2/graphics/smoke-99131.jpg) 均可见烟囱与烟带之间断成串珠。取 `?t=99117&view=follow&ship=g40&clean=1`，保持跟随至少 14 秒。中弹前已经存在，不能用中弹后的机械损伤解释。99121 秒测得航速 27.72 节，现场风速约 6.53 m/s。建议在 `src/scene/effects.mjs:43–78` 根据舰速与风速之差控制颗粒空间间距，给源头加短的连续烟芯，远端仍可用稀疏粒子。注意保持同一时刻可复现。

### 中 · G6　恢复 WebGL 后暂停海面丢失细波

运行 [恢复试验](../../output/playwright/v2/graphics/restore-sea.mjs)。在 `?t=56913&quality=2&clean=1` 暂停，用 WEBGL_lose_context 扩展模拟中断和恢复，按 D 返回。截图对照为 [原画面](../../output/playwright/v2/graphics/sea-before.jpg)、[恢复后](../../output/playwright/v2/graphics/sea-after.jpg)、[按左再按右](../../output/playwright/v2/graphics/sea-redrawn.jpg)。三张均为 56913 秒、狮号和同一镜头。

[测量](../../output/playwright/v2/graphics/regenerate.json) 显示，顶部 200 行无差异，下方 270 行 RGB 平均绝对差为 7.706/255，最大差为 115。前后跳转后两区差异均归零。检查 `src/main.mjs:427–433` 和 `src/scene/spectrum.mjs:113–118`，重建上下文后旧时间戳仍可使同一时刻提前返回。建议恢复时清除波谱的有效时间戳并重绘离屏纹理。正常拖动也应保留原有时间缓存。

### 低 · G7　不倦号沉没末段的画面缺少视觉参照

[16:03:58](../../output/playwright/v2/graphics/indef-late.jpg) 与 [16:04:31](../../output/playwright/v2/graphics/indef_151.jpg) 已主要是烟和空海面，卡片仍为“正在沉没”。[实测导演分段](../../output/playwright/v2/graphics/more.json) 在 57880 秒才转到新西兰号。从前一截图算，1× 尚有 42 秒，导览约 4.59 秒。允许片刻留白，原速时可切向相邻舰的尾流和对方视线，保留现场气氛与位置，不必人为延长燃烧。

### 低 · G8　战场中的钢材与舾装遮蔽偏弱

[从舰桥观察炮塔](../../output/playwright/v2/graphics/kick--0.5.jpg) 和 [G40 近景](../../output/playwright/v2/graphics/close-g40-99125.jpg) 可辨分件、船壳接缝和锈痕，炮管轴套、炮座与甲板的接触阴影仍偏薄。翻转舰体上的完好甲板和索具较抢眼。可把档案展台已有的局部遮蔽思路用于重点舰近景，静态部分预烘焙，旋转部件使用局部接触阴影，并与已受损部位的局部变形一起检查。参见 `src/scene/steel.mjs:140,186,247–259`。

## 实机核查记录

**画面与物理。** [首屏](../../output/playwright/v2/graphics/first.jpg) 的狮号从炮口闪光过渡到烟雾，海上亮斑同步消退。舰桥在 [开火前](../../output/playwright/v2/graphics/kick--0.5.jpg)、[0.15 秒](../../output/playwright/v2/graphics/kick-0.15.jpg)、[0.6 秒](../../output/playwright/v2/graphics/kick-0.6.jpg)、[2.5 秒](../../output/playwright/v2/graphics/kick-2.5.jpg) 具有不同状态。

- [物理采样](../../output/playwright/v2/graphics/physics.json) 中，狮号向吕措夫号的 343 mm 首发在 56884 秒离膛，炮口至弹着点水平距离 14.05 km，飞行 24.553 秒。直接读三维弹丸实例矩阵，发射、四分之一、二分之一、四分之三、落水前 0.01 秒的高度约为 13、611、785、570、1 米。A 炮塔一侧炮管后坐量在 +0.15 秒约 0.931 米，另一侧为零，+2.5 秒复位。16:00:01 至 16:06:20 五次抽样中 Q 塔为停用状态，角度保持不变，A 塔仍转动。以上为演示测量。
- [腓特烈大帝号回转与编队](../../output/playwright/v2/graphics/finish-sheet-12.jpg) 在 66780 至 66940 秒按 40 秒间隔取样，航向依次为 44.45°、75.88°、112.55°、149.22°、185.89°，速度约 13.86 至 14.99 节。俯瞰能看出弯曲尾流、相邻舰和低云造成的遮蔽。
- 涅斯托尔号的两枚示例鱼雷分别在 59150 和 59163 秒发射，推演速度均 29 节，航程 9800 米，约 657 秒。对比 [弹道开](../../output/playwright/v2/graphics/shell-on.jpg) / [关](../../output/playwright/v2/graphics/shell-off.jpg)、[雷迹开](../../output/playwright/v2/graphics/fish-on.jpg) / [关](../../output/playwright/v2/graphics/fish-off.jpg)，关闭后仍可见物理尾流。
- 不倦号在首次爆炸约 46 秒后出现另一次爆炸，玛丽女王号有多处起火与倾斜，无敌号两端出水，波美拉尼亚号单独翻转舰艉。参见 [白天战损](../../output/playwright/v2/graphics/sweep-sheet-12.jpg)、[无敌号残骸](../../output/playwright/v2/graphics/sweep-sheet-24.jpg)、[凌晨覆没](../../output/playwright/v2/graphics/sweep-sheet-72.jpg)。[暮光与夜间灯束](../../output/playwright/v2/graphics/sweep-sheet-48.jpg)、[夜间碰撞及黑王子号](../../output/playwright/v2/graphics/sweep-sheet-60.jpg)、[黎明低机位](../../output/playwright/v2/graphics/dawn-low.jpg) 有不同的环境光、雾和反射。夜间未照亮目标的细部辨识度很低，应保留真实视认限制。

**导演、界面与档案。** [操作日志](../../output/playwright/v2/graphics/controls.json) 记录播放、暂停、事件前后、±15 秒、日期跳转、章节、从序章开始、视角、图层、速度、画质、字幕、慢放开关、声音、全屏、纯净、海图缩放、说明与点舰。四名指挥官均已切换，并走通 [军官介绍](../../output/playwright/v2/graphics/officer.jpg) 到 [指挥官情报](../../output/playwright/v2/graphics/intelligence.jpg)。开场文字有国别标识。检查了 [4:3](../../output/playwright/v2/graphics/aspect-1280x960-56884.jpg)、[16:10](../../output/playwright/v2/graphics/aspect-1920x1200-56884.jpg) 和 [21:9](../../output/playwright/v2/graphics/aspect-2520x1080-69850.jpg) 两个典型镜头。

- 拖动开场导演镜头时仍保持狮号为中心及导演模式，1× 播放约 1.95 秒时仍在接管，约 5.54 秒时已自动回接。[实际操作记录](../../output/playwright/v2/graphics/finish.json) 和 [连帧](../../output/playwright/v2/graphics/finish-sheet-12.jpg) 可查。另以实际程序的导演取景函数遍历 4213 次齐射，在首发 +0.03 秒筛出 329 次开火方正被导演跟拍且非海图的场景。目标字段全部一致，按水平、垂直视角分别估算均在视场内，最大水平偏角 8.33°。[方向采样](../../output/playwright/v2/graphics/alignment.json) 不代表远舰一定能穿过雾、烟和前景被看见。
- 真实拖动从 66600 秒到 86872.28 秒再回，回到相同爆炸时点。两张 JPEG 在屏幕 y=120–815 行的 RGB 差值最大 2/255，均差低于 0.001/255。见 [回拖前](../../output/playwright/v2/graphics/inv-time-a.jpg)、[夜战](../../output/playwright/v2/graphics/inv-time-b.jpg)、[回拖后](../../output/playwright/v2/graphics/inv-time-c.jpg) 与 [误差记录](../../output/playwright/v2/graphics/restore.json)。
- 首次脚本检索吕措夫号误选到弹窗背后的同名讲解按钮，导致自动点击超时。改用弹窗内舰艇行，在独立 [档案重测](../../output/playwright/v2/graphics/profiles.json) 中完成检索、旋转、标尺、照片、六个分页、跟随和海图定位，并验证讲解词入口。该超时属于测试定位错误。见 [吕措夫号](../../output/playwright/v2/graphics/profiles-sheet-0.jpg)、[重点舰一](../../output/playwright/v2/graphics/profiles-sheet-12.jpg)、[重点舰二](../../output/playwright/v2/graphics/profiles-sheet-24.jpg)。军舰照片、明信片和同级舰代用图有相应说明。

**史料与原表。** [事件详解](../../output/playwright/v2/graphics/sources.jpg) 和 [炮术对读](../../output/playwright/v2/graphics/ranges.jpg) 区分推演和观测。读取该构建的 `data/range-observations.csv`，372 行中 270 行有主比对舰差值，绝对差中位数 816 米，平均 1153 米，46 条超过 2 千米。例如复仇号 D382，19:30 原表折算 8686.8 米，推定比对舰的复原舰心距 16921 米。目标原描述含“疑属”，应在相关镜头和射线提示中保留不确定性。原始报时、测距误差及舰艇辨认都可能影响比对，不能从该差值单独认定史实有错。[计算依据](../../output/playwright/v2/graphics/summary.mjs)

**音效。** [声音设置](../../output/playwright/v2/graphics/mix.jpg) 含四路可调通道。测试时用 Web Audio AnalyserNode 旁路读取信号，无系统音量修改。开启音效的 [玛丽女王号首播](../../output/playwright/v2/graphics/cold-1-0.json) 音乐、环境、战斗通道短窗 RMS 峰值分别约 0.0086、0.0303、0.2320。到 59163.824 秒，战斗音事件已触发 4 次。未将该测量用于推断音色优劣、方向准确性或版权归属。

## 运行性能与复测方法

[原始性能记录](../../output/playwright/v2/graphics/performance.json) 按实测 rAF 帧间隔统计，未在计时过程中截图。下列为各段的完整窗口平均值和第 95 百分位帧时间。自动画质以最终绘制缓冲区尺寸列出。多次测量会受同机负载、驱动缓存、首次绘制和可见舰数影响。

| 窗口与画质 | 场景、倍率 | 测量秒数 | FPS | P95 帧时间 | 结束缓冲区 |
|---|---|---:|---:|---:|---:|
| 1080P 自动 | 狮号开场 1× | 7.6 | 86.0 | 20.8 ms | 1920×1080 |
| 1080P 高 | 跨射 1× | 5.2 | 75.3 | 27.7 ms | 1920×1080 |
| 1080P 高 | 玛丽女王号首爆 1× | 6.5 | 57.7 | 34.7 ms | 1920×1080 |
| 1080P 高 | 夜间探照灯 1× | 5.1 | 78.2 | 20.8 ms | 1920×1080 |
| 1080P 高 | 德舰回转 15× | 4.9 | 49.8 | 48.5 ms | 1920×1080 |
| 1080P 极高 | 玛丽女王号 1× | 6.0 | 44.5 | 41.7 ms | 2188×1231 |
| 2K 自动 | 玛丽女王号 1× | 8.4 | 48.2 | 34.8 ms | 1971×1108 |
| 4K 自动 | 玛丽女王号 1× | 11.5 | 27.8 | 90.3 ms | 2320×1305 |
| 1080P 自动 | 同进程再次播放玛丽女王号 1× | 10.3 | 92.9 | 20.7 ms | 1920×1080 |

从发起导航到页面设置 ready 的时长为 4.245–6.370 秒。上述浏览器日志没有捕获页面异常、HTTP 4xx/5xx 或控制台警告和错误。4K 自动样本中有 48 次帧间隔超过 50 ms，14 次超过 100 ms。建议提前根据缓冲区像素量设置合理的起始比例，再针对烟雾覆盖面积调整体积积分和反射分辨率，复测时维持场景事件与舰数一致。

所有脚本在 [证据目录](../../output/playwright/v2/graphics/)，共用 `helpers.mjs`，依赖仓库已安装的 playwright、sharp 和系统 Chrome。保持指定构建监听 1922 端口，在仓库根目录执行 `node output/playwright/v2/graphics/cold.mjs` 可重跑首爆对照。其余脚本按相同方式运行。`sweep.mjs` 为跨阶段抽测，`physics.mjs` 为物理量和开火取景，`performance.mjs` 为帧率，`restore-sea.mjs` 为上下文重建。直接重跑会更新同目录证据，后续版本建议另存路径。精确跳转脚本在跨舰切换时偶尔短暂显示“已定位到该舰损失前 20 秒”提示，记录以每张截图附带的 t 与 endT 为准。
