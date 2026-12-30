# 战巡队形的离线拟合

在项目根目录运行 `node tools/database.mjs`，继而执行 `python tools/fitting/runs.py`。Python 需要 NumPy、SciPy。输出到 `output/tmp/fit-runs.json`。本程序只提出一组候选航迹，不在播放时运行。需另行应用时运行 `node tools/fitting/apply-runs.mjs`，该步骤会覆盖 `data/tracks.mjs` 相应时间段，已有手工修改请先留存版本。

1. `reference.json` 保存早期资料拟合前的控制点。将时间换成 GMT 分钟。方位取真北顺时针，距离在内部用海里和千米，源码逐项注明。
2. 将每个航位表示为站位样条控制点的线性组合。软约束包括战史图估读的相对向量、发令前后航向、单舰表尺距离、相对舷角、沉没区和航速。近邻炮表读数按时间分箱降权，反双曲正弦减弱离群点的影响。方向误差按圆周处理。优化器使用解析雅可比矩阵。权重为编者判断，不能解释为仪器误差分布或置信区间。
3. 逆算时德舰后续舰用近似延迟。最终编译按实际曲线长度、单舰最大航速、舵角变化、舰间距再处理。`data/approach.mjs` 实现 09 时 40 分后的防潜航段、信号 293 和 306 的不同转向以及希佩尔掉头圆弧。`data/stations.mjs` 再处理队尾掉速、阵位变动和战损。
4. 依次执行 `node tools/bake.mjs`、`node tools/kinematics.mjs --pairs --step=2`、`node tools/torpedo-audit.mjs`、`npm test` 和 `node tools/study-export.mjs`。核对操舰和武器回归，查看关键节点后再采纳。任何航迹改变都可能影响原先能穿过编队空隙的雷迹。未命中鱼雷仅可在发射时间和方向的合理推演范围内调整。
5. 用 `node tools/range-metrics.mjs 8ab8288` 取得相同读数下旧新模型的绝对差。没有本地版本历史时省略末项。详见 `output/verification/record-residuals.json`。指标混合炮用距离、测距和估计值，部分已参与拟合，不能用作独立外推证据。记录采用时刻、校时、比对舰、原卷页码和逐行差值均见网页或 `public/data/range-observations.csv`。