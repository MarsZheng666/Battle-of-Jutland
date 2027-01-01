# 日德兰海战 · Battle of Jutland

**简体中文** · [English](README.en.md)

《日德兰海战》是一个在浏览器中运行的交互式 3D 战役复现项目。它以英德双方的战报和历史航迹图为依据，重现 1916 年 5 月 31 日至 6 月 1 日英国皇家海军与德国公海舰队在北海的交锋。

从战前部署到主力交锋、夜战与撤离，**16 章中文解说**串联起 **250 艘参战舰艇** 的行动。你可以随时暂停，在三维战场、战术海图和指挥官视角之间切换，对照当时的电报，了解双方如何在情报有限的情况下作出决策。

**[下载展览包](https://github.com/MarsZheng666/Battle-of-Jutland/archive/refs/tags/viewer-v1.0.0-alpha.3.3.zip)** · [快速启动](#快速启动) · [操作速查](#操作速查) · [开发](#从源码运行)

![5 月 31 日 15:48，英国战列巡洋舰狮号向远处的德国舰队开火。网页实机截图。](docs/screenshots/hero.jpg)

## 快速启动

先安装 [Node.js 22 或更新版本](https://nodejs.org/)，再下载并完整解压 **[离线展览包（ZIP）](https://github.com/MarsZheng666/Battle-of-Jutland/archive/refs/tags/viewer-v1.0.0-alpha.3.3.zip)**。模型、照片和音频都在包内。建议使用支持 WebGL 2 的桌面浏览器，开启硬件加速。

- **Windows**　双击 `启动展览.cmd`。启动器会选择空闲端口并打开浏览器。若未打开，请复制终端中的网址。
- **macOS / Linux**　在解压后含有 `dist` 和 `tools` 的目录中运行 `node tools/serve.mjs`，打开 [本地展览](http://127.0.0.1:1918/)。

观看时保持终端开启，结束时按 `Ctrl+C`。仅访问外部馆藏和报告原文时需要联网。

<details>
<summary>打不开网页，或只能看到海图？</summary>

- 请通过启动器或本地服务器访问。直接双击 `index.html` 会影响浏览器读取航迹和材质。
- 如果目录中没有 `dist`，请确认下载的是展览包。GitHub 的 **main** 分支的 **Code → Download ZIP** 下载的是源码，需先[构建](#从源码运行)。
- 如果默认端口被占用，运行 `node tools/serve.mjs dist 0`，打开终端打印的网址。
- 无法启用 WebGL 2 时，可在展览地址末尾添加 `?chartOnly=1`，使用交互海图、时间轴和舰艇档案。

</details>

## 第一次观看

首屏停在 5 月 31 日 15:48 的重炮交火。按 **空格** 从这里播放。点左侧 **从序章观看** 可从战前部署开始，默认导览全程约 72 分钟。

1. **跟随远处的敌舰。** 打开右下角「战术增强」，左键点远处的「吕措夫号」，镜头会飞近并跟随它。右键点舰体查阅档案，按 `Esc` 关闭，按 `R` 恢复导演。
2. **看杰利科收到的情报。** 点底部时钟跳到 5 月 31 日 18:14:00。按 `V` 选「指挥官视角」和杰利科，读狮号刚送到的敌情。再按 `V` 切到「战术海图」，看看[一分钟后舰队如何展开](docs/screenshots/deployment.jpg)。
3. **核对夜战时间。** 跳到 5 月 31 日 22:20:00，按 `R` 回到夜战现场。打开「事件详解」中的「史料与校勘」，对照分队长和都柏林号舰长记下的两个开火时刻。

### 四个值得回看的时刻

选择「电影导演」，点击底部时钟输入图中日期和时间。全展使用格林尼治平时（GMT），点击截图可放大。

| 05-31　16:26:04 | 05-31　19:23:00 |
| :--- | :--- |
| [<img src="docs/screenshots/queen-mary.jpg" alt="玛丽女王号前部爆炸，烟柱笼罩舰体" width="440">](docs/screenshots/queen-mary.jpg) | [<img src="docs/screenshots/turn-away.jpg" alt="海图上的英国战列线向外转向，规避鱼雷" width="440">](docs/screenshots/turn-away.jpg) |
| 玛丽女王号爆炸 | 英国战列线转向规避鱼雷 |
| **05-31　22:20:32** | **06-01　03:35:05** |
| [<img src="docs/screenshots/dublin.jpg" alt="探照灯从暗处指向都柏林号" width="440">](docs/screenshots/dublin.jpg) | [<img src="docs/screenshots/revenge.jpg" alt="晨光中的复仇号向空中的飞艇开火" width="440">](docs/screenshots/revenge.jpg) |
| 探照灯照亮都柏林号 | 复仇号向飞艇开火 |

## 操作速查

| 功&nbsp;能 | 操作 |
| :--- | :--- |
| 播放 | `空格` 播放或暂停，`C` 选章，`[` / `]` 跳到前后事件。 |
| 定位 | 拖动时间轴或点击时钟。按 `←` / `→` 移动 15 秒，按住 `Shift` 移动 5 分钟。 |
| 倍速 | `+` / `−` 调整导览节奏或手动倍率，`0` 恢复默认导览速度。调速保留镜头与暂停状态。 |
| 跟随 | 拖动鼠标绕舰，滚轮缩放，导演仍会按时切舰。左键点舰名或舰体跟随，`R` 恢复导演。 |
| 档案 | 三维场景中右键点舰名或舰体，`I` 查看当前舰。触屏先点目标，再点当前舰名。海图上单击查阅。 |
| 视角 | `V` 选择视角，`T` 切换战术海图与电影导演。`L` 开关舰名、航迹、炮弹和鱼雷轨迹。 |
| 移动 | 按 `W` `A` `S` `D` 任一键进入自由观察并移动，`Q` / `E` 下降或上升，`Shift` 加速。 |
| 观赏 | `H` 隐藏界面，`F` 全屏，`M` 开关声音。设置里可切换中文解说面板和字幕。 |

## 史料与复原

展览从 **5 月 30 日 17:40 的战前部署** 延伸至 **6 月 1 日 12:00**。舰艇名录包含英方 151 艘、德方 99 艘，涵盖 76 个舰级。另有 3 个附录对象。全展收录 229 个事件、320 个炮战时段、100 条鱼雷轨迹和 681 条来源索引。

- **史料确认**　编制、主要命令、重要遭遇与损失有记录可查。不同报告的时间或归因有分歧时，见「事件详解」。
- **合理推演**　连续舰位、转弯外倾、部分交火配对与弹着点由模型重建。演示的发射次数不能直接当作历史用弹量。
- **艺术性复原**　海浪、烟尘、火光与部分舰桥细节用于表现现场环境。档案里的照片如摄于其他年份或取自同级舰，图注会说明。

研究引用请追溯到原报告，并注明展览版本与 GMT 时刻。航向由真北顺时针计量，航速用节，距离用米或海里。更多说明见[制作日志](docs/制作日志.md)与[影像许可](docs/影像许可.md)。

<details>
<summary>查找史料索引、数据表和更多实机截图</summary>

| 主&nbsp;题 | 资料 |
| :--- | :--- |
| 事件与决策 | [时间轴](data/chronology.txt) · [来源索引](data/sources.json) · [指挥官情报](data/commands.mjs) · [射距校勘](data/ranges.txt) |
| 舰艇与编制 | [舰艇名录](public/data/fleet.csv) · [编队](data/formations.txt) · [舰级](data/classes.txt) · [造船厂](data/shipyards.json) |
| 交战与损失 | [航迹约束](data/stations.mjs) · [炮战](data/fire.txt) · [用弹对照](public/data/ammunition.csv) · [鱼雷](data/torpedoes.txt) · [战损](data/incidents.txt) · [夜战照明](data/searchlights.txt) |
| 实机截图 | [狮号档案](docs/screenshots/lion.jpg) · [炮弹轨迹](docs/screenshots/salvo.jpg) · [鱼雷发射](docs/screenshots/torpedo-start.jpg) · [战术海图](docs/screenshots/chart.jpg) · [全部截图](docs/screenshots/) |

</details>

## 从源码运行

开发环境使用 Git、Node.js 22.19 和 npm。首次安装依赖需要联网。

```sh
git clone https://github.com/MarsZheng666/Battle-of-Jutland.git
cd Battle-of-Jutland
npm ci
npm run dev
```

打开 [开发版](http://127.0.0.1:1916/)。按 `Ctrl+C` 停止开发服务后，可在仓库根目录测试并运行生产构建。

```sh
npm test
npm run build
npm start
```

打开 [本地构建](http://127.0.0.1:1918/)。部署时将 `dist/` 的内容发布到静态 HTTP 或 HTTPS 站点，保留目录结构。运行无需 API 密钥或独立数据库。

- **工程入口**　[主程序](src/main.mjs) · [战役仿真](src/sim/) · [舰船模型](src/models/) · [Three.js 场景与海面](src/scene/) · [交互界面](src/ui/) · [音频](src/audio/) · [静态资源](public/)
- **模型与工具**　[独立 GLB 模型包](https://github.com/MarsZheng666/Battle-of-Jutland/archive/refs/tags/models-v1.0.0-alpha.3.zip) · [模型导出说明](docs/模型导出.md) · [数据生成与版本复现](docs/开发与复现.md)。网页直接生成舰船，运行展览无需下载 GLB。

## 版本与验证

[展览源码 v1.0.0-alpha.3.3](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.3.3) · [更新记录](CHANGELOG.md) · [测试代码](tests/) · [浏览器实测](output/verification/) · [核验范围与已知限制](docs/交付核验.md)

`v1.0.0-alpha.3.3` 通过 95 项自动测试和 12 组浏览器回归。[第三轮独立审查](reviews/README.md)对 `v1.0.0-alpha.3` 的抽样均分为 **90.33/100**，尚未达到 95 分目标。后续补丁仅做专项复核，未重新评定总分。

历史照片按[逐项许可与署名](docs/影像许可.md)使用。环境光和船体材质采用 [Poly Haven](https://polyhaven.com/license) 的 CC0 素材，海岸线来自 [Natural Earth](https://www.naturalearthdata.com/)。第三方库与字体遵循各自许可。仅供研究的扫描件和未获再发布许可的舰图未收入仓库。
