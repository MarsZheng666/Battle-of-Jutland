# 日德兰海战 · 预构建展览

[下载此版 ZIP](https://github.com/MarsZheng666/Battle-of-Jutland/archive/refs/tags/viewer-v1.0.0-alpha.3.3.zip) 并完整解压。需要 Node.js 22 或更新版本。Windows 可双击 **启动展览.cmd**，保持终端窗口开启。其他系统在解压目录执行 `node tools/serve.mjs`，随后打开 [展览](http://127.0.0.1:1918/)。使用支持 WebGL 2 的浏览器。如需仅显示海图，可用 [海图模式](http://127.0.0.1:1918/?chartOnly=1)。

首次观看可点「从序章观看」。空格播放与暂停，C 打开章节，I 查舰艇资料，T 看海图，L 调整标注，H 隐藏界面。中文讲解采用文字与字幕。

三维视角下左键点击舰名或舰体飞近并跟随，右键单击打开档案。海图单击查档。按 **+ 或 −** 调整导览节奏或手动倍率，按 **0** 恢复默认导览速度。调速会保持当前视角。

拖动鼠标绕舰观察时，电影导演仍会准时切到下一艘舰。按 W、A、S、D 任一键直接进入自由观察并移动，按 R 恢复导演或重置取景。

本分支对应 [修订版源码](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.3.3)。战术与航迹含推演，详见网页史料考证、[研究与版本记录](https://github.com/MarsZheng666/Battle-of-Jutland/blob/main/docs/制作日志.md)及[独立评审](https://github.com/MarsZheng666/Battle-of-Jutland/tree/main/reviews)。存档原图及第三方许可见 `docs` 与 `licenses`。如需在静态服务器发布，请使用 `dist` 目录内的文件并保留署名信息。
