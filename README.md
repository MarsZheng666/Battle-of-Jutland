# 日德兰海战 · Battle of Jutland

1916 年 5 月 31 日至 6 月 1 日，北海。沿同一条时间轴查看两支舰队的行动、舰长报告与指挥官当时收到的消息。网页采用中文解说，战术图和 Three.js 三维场景共用航迹与时间。

![狮号在向南奔驶阶段开火，网页实机截图](docs/screenshots/hero.jpg)

**[下载预构建展览包](https://github.com/MarsZheng666/Battle-of-Jutland/archive/refs/tags/viewer-v1.0.0-alpha.3.3.zip)**　·　[固定源码](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.3.3)　·　[三维模型](https://github.com/MarsZheng666/Battle-of-Jutland/tree/models-v1.0.0-alpha.3)　·　[独立审查](reviews/README.md)

解压展览包后，在装有 Node.js 22 或更新版本的 Windows 电脑上双击 **启动展览.cmd**。其他系统可在解压目录运行 `node tools/serve.mjs` 后打开 [本地展览](http://127.0.0.1:1918/)。预构建包无需 npm 安装。网页场景、模型、音效与文字均可离线运行，查看在线史料需要网络。

本版收录 16 章、229 个叙事节点、250 艘参战舰艇、3 个附录对象、320 个炮战时段、100 条鱼雷轨迹和 681 条来源索引。一次射击时段可包括多轮齐射，轨迹条数不等于历史发射总数。第三轮抽样均分 **90.33/100**，尚未达到 95 分目标。[修订版核验与限制](docs/交付核验.md)列出实际测试范围与残留问题。

## 从源码运行

准备 Node.js 22.19 或兼容的更新版本和开启硬件加速的桌面浏览器。首次安装需要网络。构建所需的模型源码、海图、预编译航迹、纹理、影像和音频都在仓库内。

```sh
git clone https://github.com/MarsZheng666/Battle-of-Jutland.git
cd Battle-of-Jutland
npm ci
npm run dev
```

打开 [开发版](http://127.0.0.1:1916/)。需要从本地固定构建运行时，先停止同端口的旧服务，在仓库根目录执行以下命令。

```sh
npm test
npm run build
npm start
```

打开 [本地构建](http://127.0.0.1:1918/)。部署时将 `dist/` 的内容放到静态站点根目录，保留文件名与子目录。用 HTTP 或 HTTPS 提供页面。无法初始化 WebGL 2 时，可用 [海图模式](http://127.0.0.1:1918/?chartOnly=1)。无须 API 密钥和数据库服务。

## 第一次观看

- 首屏位于狮号开火前后。用空格从此刻播放，点击左侧 **从序章观看** 可按导览节奏从头开始。按 **C** 打开章节目录。
- 拖动底部时间轴，左右方向键调整 15 秒，按住 Shift 调整 5 分钟。方括号键跳到前后事件。
- 按 **+ / −** 加减速，小键盘也可用。导览时调整全片节奏，手动倍率下按档切换。按 **0** 回到默认导览速度，保持原视角、当前时刻和播放状态。
- 切换到[战术增强](http://127.0.0.1:1918/?enhanced=1)后，**左键单击舰名或舰体**飞近并跟随，**右键单击**直接查看档案。触屏可先点目标，再点当前舰名查看档案。海图仍可直接单击查阅。
- 电影导演中拖动鼠标绕舰，滚轮缩放。镜头仍按时间轴自动切舰。按 **W、A、S、D** 任一键直接进入自由观察并移动，**Q / E** 下降或上升，**Shift** 加速。按 **R** 恢复导演或重置取景，**T** 切换海图和电影镜头。
- 按 **L** 调整图层。战术增强可独立显示炮弹与鱼雷轨迹。按 **I** 查阅焦点舰，点击解说中的舰名或指挥官名可追溯经历与命令。小屏幕的字幕按语意分段，轻触可看全文。
- **H** 隐藏界面，**M** 静音。音频需用户操作后启动。配乐、环境音与战斗音效有独立音量。中文讲解以文字和字幕显示。

| 观测炮弹与目标 | 舰艇档案和馆藏对照 |
| --- | --- |
| ![炮弹轨迹](docs/screenshots/salvo.jpg) | ![狮号档案](docs/screenshots/lion.jpg) |
| **鱼雷发射与航迹** | **同一交战阶段的战术海图** |
| ![鱼雷](docs/screenshots/torpedo-start.jpg) | ![战术图](docs/screenshots/chart.jpg) |

[指挥官经历](docs/screenshots/leader.jpg)　·　[主副炮用弹核对](docs/screenshots/rounds.jpg)　·　[6 月 1 日的空中侦察](docs/screenshots/airship.jpg)　·　[复仇号对空射击](docs/screenshots/revenge.jpg)

| 夜战中遭照射的都柏林号 | 波美拉尼亚号倾覆的舰艉 |
| --- | --- |
| ![交叉照射](docs/screenshots/dublin.jpg) | ![舵与螺旋桨](docs/screenshots/pommern.jpg) |

[威斯特法伦号的识别灯](docs/screenshots/signal.jpg)　·　[照明记录与证词差异](data/searchlights.txt)　·　[逐秒定位回归](output/verification/night.json)

## 史料与复原

名录按 151 艘英国舰艇和 99 艘德国舰艇编制，现场附录另列。展示时间采用 GMT。位置在北纬 57°、东经 6° 附近按局部平面投影重建。距离以米或海里表示，航速用节，航向从真北顺时针计量。

单舰报告、海军部炮表与战后航迹图之间有出入。事件页分别列出史料、推演依据与争议。航迹插值、具体目标、部分弹数分配与炮弹落点属于复原。烟雾形态、浪花和镜头编排属于艺术处理。未核实的资料和使用限制见各舰档案。请在研究中引用原报告，并记录网页对应的 Git 提交。

| 资料与工程 | 位置 |
| --- | --- |
| 事件及证据索引 | [时间轴](data/chronology.txt) · [来源](data/sources.json) · [射距校勘](data/ranges.txt) |
| 编制及舰历 | [编队](data/formations.txt) · [舰级](data/classes.txt) · [舰厂](data/shipyards.json) · [舰艇名录](public/data/fleet.csv) |
| 战场数据 | [航迹约束](data/stations.mjs) · [炮战](data/fire.txt) · [用弹对照](public/data/ammunition.csv) · [鱼雷](data/torpedoes.txt) · [战损](data/incidents.txt) |
| 独立模型文件 | [导出、查表和验证](docs/模型导出.md) · [模型包下载](https://github.com/MarsZheng666/Battle-of-Jutland/archive/refs/tags/models-v1.0.0-alpha.3.zip) |
| 运行资源 | [参数化舰体与构件](src/models/) · [场景与水面](src/scene/) · [声音](src/audio/) · [静态素材](public/) |
| 交互与仿真 | [入口](src/main.mjs) · [战役状态](src/sim/) · [界面](src/ui/) |
| 验证及修订 | [测试](tests/) · [实测数据](output/verification/) · [独立审查](reviews/) · [制作日志](docs/制作日志.md) · [版本记录](CHANGELOG.md) |
| 素材与方法 | [影像出处和许可](docs/影像许可.md) · [复现与版本管理](docs/开发与复现.md) |

## 素材范围

原稿和浏览器优化素材分开保留。仅供研究的史料扫描件、未获再发布许可的舰图、临时缓存、私有音色和试录均不入库。历史照片请逐项遵守各自许可与署名要求。北海环境光和船体材质使用 [Poly Haven](https://polyhaven.com/license) 的 CC0 素材，海岸线取自 [Natural Earth](https://www.naturalearthdata.com/)。第三方代码和字体遵守各自随附的许可。
