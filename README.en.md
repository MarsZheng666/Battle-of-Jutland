# Battle of Jutland

[简体中文](README.md) · **English**

*Battle of Jutland* is an interactive 3D reconstruction of the clash between Britain's Royal Navy and Germany's High Seas Fleet in the North Sea on 31 May and 1 June 1916. The exhibition runs in your browser and draws on British and German action reports and historical track charts.

Follow **250 ships across 16 chapters**, from the fleets' departure through the main engagement, the night fighting and the withdrawal. Pause at any moment to compare the view from a ship's bridge with the tactical chart. Switch to a commander's perspective to see which reports had reached him by then.

**[Download the exhibition](https://github.com/MarsZheng666/Battle-of-Jutland/archive/refs/tags/viewer-v1.0.0-alpha.3.3.zip)** · [Quick start](#quick-start) · [Controls](#controls) · [Run from source](#run-from-source)

![HMS Lion fires towards the German battlecruisers at 15:48 on 31 May. Screenshot from the exhibition.](docs/screenshots/hero.jpg)

**Language** — The interface, commentary and subtitles are in Simplified Chinese. This guide pairs the on-screen labels with English translations.

## Quick start

Install [Node.js 22 or later](https://nodejs.org/), then download and extract the entire **[offline exhibition ZIP](https://github.com/MarsZheng666/Battle-of-Jutland/archive/refs/tags/viewer-v1.0.0-alpha.3.3.zip)**. It includes the ship models, photographs and audio. Use a desktop browser with WebGL 2 and hardware acceleration enabled.

- **Windows** — Double-click `启动展览.cmd`. The launcher picks a free port and opens your browser. If the browser doesn't open, copy the address shown in the terminal.
- **macOS or Linux** — Open a terminal in the extracted folder containing `dist` and `tools`. Run `node tools/serve.mjs` and open the [local exhibition](http://127.0.0.1:1918/).

Keep the terminal open while viewing. Press `Ctrl+C` to stop the server. Once installed, the exhibition works offline. Links to external collections and original reports require internet access.

<details>
<summary>Having trouble starting the exhibition or seeing only the chart?</summary>

- Use the launcher or the local server. Opening `index.html` directly can prevent your browser from loading ship tracks and textures.
- If the folder has no `dist` directory, check which ZIP you downloaded. **Code → Download ZIP** on the `main` branch gives you the [source code](#run-from-source), which requires a build.
- If the default port is busy, run `node tools/serve.mjs dist 0` and open the address printed in the terminal.
- If WebGL 2 is unavailable, append `?chartOnly=1` to the exhibition URL. The interactive chart, timeline and ship records remain available.

</details>

## First visit

The opening shot is paused at 15:48 on 31 May, as the battlecruisers exchange fire. Press **Space** to play from here. To start with the fleets' deployment, select **从序章观看** (Watch from the prologue) on the left. The full guided tour takes about 72 minutes at its default pace.

The clock at the bottom uses **Greenwich Mean Time (GMT)**. Click it, select the date, enter the time and click **跳转** (Go).

1. **Follow a distant ship.** At the opening scene, select **战术增强** (Tactical overlay) at the bottom right. Left-click **吕措夫号** (SMS *Lützow*) to fly over and follow her. Right-click the hull to open her record. Press `Esc` to close it and `R` to return to the director.
2. **See what Jellicoe knew.** Jump to **31 May, 18:14:00**. Press `V`, choose **指挥官视角** (Commander's view), then **杰利科** (Jellicoe). Read the report from HMS *Lion* on the bearing of the German battle fleet. Press `V` again and select **战术海图** (Tactical chart) to see both fleets. [One minute later](docs/screenshots/deployment.jpg), the British battle line begins to form.
3. **Compare two accounts of the night action.** Jump to **31 May, 22:20:00** and press `R`. Open **事件详解** (Event details) and find **史料与校勘** (Sources and notes). The squadron commander recorded the opening of fire at 22:20. The captain of HMS *Dublin* recorded it at 22:40.

### Four moments to revisit

Press `R` for **电影导演** (Director) and use the clock to visit each moment. Click any screenshot to enlarge it.

| 31 May · 16:26:04 | 31 May · 19:23:00 |
| :--- | :--- |
| [<img src="docs/screenshots/queen-mary.jpg" alt="Smoke rises above the forward section of HMS Queen Mary after an explosion." width="440">](docs/screenshots/queen-mary.jpg) | [<img src="docs/screenshots/turn-away.jpg" alt="The tactical chart shows the British battle line turning away from incoming torpedoes." width="440">](docs/screenshots/turn-away.jpg) |
| HMS *Queen Mary* explodes. | The British battle line turns away from torpedoes. |
| **31 May · 22:20:32** | **1 June · 03:35:05** |
| [<img src="docs/screenshots/dublin.jpg" alt="Searchlight beams converge on HMS Dublin in the darkness." width="440">](docs/screenshots/dublin.jpg) | [<img src="docs/screenshots/revenge.jpg" alt="HMS Revenge fires at an airship in the early morning light." width="440">](docs/screenshots/revenge.jpg) |
| Searchlights pick out HMS *Dublin*. | HMS *Revenge* fires at an airship. |

## Controls

| Action | Keys and gestures |
| :--- | :--- |
| Playback | `Space` plays or pauses. `C` opens the chapters. `[` and `]` jump to the previous or next event. |
| Time | Drag the timeline or click the clock. Use `←` and `→` to move 15 seconds at a time. Hold `Shift` for five-minute steps. |
| Speed | `+` and `−` adjust the tour pace or step through manual speeds. `0` restores the default tour pace. You can change speed while paused or playing without leaving director mode. |
| Camera | Drag to orbit the current ship and scroll to zoom. The director still cuts to the next shot. Left-click a ship or its label to follow it. Press `R` to resume or reset the director's view. |
| Ship records | In 3D, right-click a ship or its label. Press `I` for the current ship. On a touchscreen, tap a ship and then its name at the bottom. On the chart, click a ship once. |
| Views | `V` opens the view menu. `T` switches between the tactical chart and the director. `L` opens the layers menu for names, ship tracks, shell trajectories and torpedo tracks. |
| Free camera | Press any of `W`, `A`, `S` or `D` to enter free camera mode and move. Use `Q` to descend, `E` to ascend and `Shift` to move faster. |
| Display | `H` hides or shows the interface. `F` toggles full screen. `M` toggles sound. In settings, choose **解说面板** (Commentary panel) or **底部字幕** (Subtitles). |

## Sources and reconstruction

The timeline runs from **17:40 on 30 May to 12:00 on 1 June 1916**. The fleet register lists 151 British and 99 German vessels across 76 classes. A merchant ship, a seaplane and an airship appear separately. The exhibition covers 229 events, 320 periods of gunfire and 100 reconstructed torpedo tracks, with 681 entries in the source index.

- **Documented events.** Reports support the order of battle, major orders, key encounters and losses. Event details flag disagreements about timing and attribution.
- **Inferred movements and actions.** The simulation estimates positions between recorded fixes, the angle of heel in a turn, some target assignments and shell impact points. For historical ammunition expenditure, consult the reports linked in the ammunition table below.
- **Artistic reconstruction.** Waves, smoke, flames and some bridge details are visual interpretations. Check photograph captions for the date and for any use of a sister ship as a reference.

For research, cite the underlying reports and record the exhibition version and GMT timestamp. Headings run clockwise from true north. Speeds are in knots and distances in metres or nautical miles. The [production notes](docs/制作日志.md) and [image credits](docs/影像许可.md) are in Chinese.

<details>
<summary>Browse the source index, data tables and screenshots</summary>

| Topic | Resources |
| :--- | :--- |
| Events and decisions | [Chronology](data/chronology.txt) · [Source index](data/sources.json) · [Commanders' reports](data/commands.mjs) · [Range observations](data/ranges.txt) |
| Fleets | [Ship register](public/data/fleet.csv) · [Formations](data/formations.txt) · [Classes](data/classes.txt) · [Shipyards](data/shipyards.json) |
| Combat | [Track constraints](data/stations.mjs) · [Gunnery](data/fire.txt) · [Ammunition](public/data/ammunition.csv) · [Torpedoes](data/torpedoes.txt) · [Damage](data/incidents.txt) · [Night lighting](data/searchlights.txt) |
| Gallery | [HMS Lion](docs/screenshots/lion.jpg) · [Shell trajectories](docs/screenshots/salvo.jpg) · [Torpedo launch](docs/screenshots/torpedo-start.jpg) · [Tactical chart](docs/screenshots/chart.jpg) · [All screenshots](docs/screenshots/) |

</details>

## Run from source

The development environment uses Git, Node.js 22.19 and npm. The first dependency installation needs internet access.

```sh
git clone https://github.com/MarsZheng666/Battle-of-Jutland.git
cd Battle-of-Jutland
npm ci
npm run dev
```

Open the [development server](http://127.0.0.1:1916/). Stop it with `Ctrl+C`. To run the tests and serve a production build, run these commands from the repository root.

```sh
npm test
npm run build
npm start
```

Open the [local production build](http://127.0.0.1:1918/). To deploy, copy the contents of `dist/` to a static HTTP or HTTPS site, preserving the directory structure. The exhibition runs without API keys or a separate database.

- **Code** — [Entry point](src/main.mjs) · [Simulation](src/sim/) · [Ship models](src/models/) · [Three.js scene and ocean](src/scene/) · [Interface](src/ui/) · [Audio](src/audio/) · [Static assets](public/)
- **Tools** — [Standalone GLB models](https://github.com/MarsZheng666/Battle-of-Jutland/archive/refs/tags/models-v1.0.0-alpha.3.zip) · [Model export](docs/模型导出.md) · [Data generation and reproducible builds](docs/开发与复现.md). The browser builds the ships procedurally, so the GLB download is optional.

## Version and verification

[Source for v1.0.0-alpha.3.3](https://github.com/MarsZheng666/Battle-of-Jutland/tree/v1.0.0-alpha.3.3) · [Changelog](CHANGELOG.md) · [Tests](tests/) · [Browser results](output/verification/) · [Test coverage and known limitations](docs/交付核验.md)

Version `v1.0.0-alpha.3.3` passed 95 automated tests and 12 browser regression suites. The [third independent review](reviews/README.md) of `v1.0.0-alpha.3` averaged **90.33/100**, below the target of 95. Subsequent patches received focused reviews without a new overall score.

Historical photographs have [individual licences and attribution requirements](docs/影像许可.md). Environment lighting and hull materials use CC0 assets from [Poly Haven](https://polyhaven.com/license). Coastlines come from [Natural Earth](https://www.naturalearthdata.com/). Third-party libraries and fonts retain their respective licences. The repository excludes research-only scans and ship plans without redistribution permission.
