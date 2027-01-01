# 日德兰海战 · 三维资源

对应 [主项目](https://github.com/MarsZheng666/Battle-of-Jutland) 的第三轮审查版本，资源标签 `models-v1.0.0-alpha.3`。本分支仅含可复用的舰船模型与索引。运行网站只需 `main` 分支。

共 136 个模型键，每个键各有原始高细节版 original、网格压缩版 optimised、中距简化压缩版 medium。250 艘参战舰与 3 个附录对象通过 index.json 中的 ships 查找 model，部分同型舰共享几何体。按 models 对应文件路径到 packs.json 查所在压缩包。标准 GLB 查看器请优先使用 original。另两版需要支持 EXT_meshopt_compression 和 KHR_mesh_quantization。长度单位米，舰艏 +X，上方 +Y，右舷 +Z。

在仓库工作目录外新建副本并校验、解包，以下为 PowerShell 命令。

```powershell
git clone --depth 1 --branch models-v1.0.0-alpha.3 https://github.com/MarsZheng666/Battle-of-Jutland.git jutland-models
Set-Location jutland-models
Get-Content SHA256SUMS | ForEach-Object {
  $expected,$file = $_ -split '  ',2
  if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $expected) { throw $file }
}
Get-ChildItem -Filter '*.tar.xz' | ForEach-Object { tar -xf $_.FullName }
```

共 13 个包，解压后约 663 MB。网页中的舰艇由参数建模代码实时构造。这里保留未损状态、材质和可动节点，海面、烟气、旗帜变形和战损效果需配合主项目运行。外形按可得史料推演，未逐舰核实的细节请勿用作船厂图纸。完整说明见 [模型导出文档](https://github.com/MarsZheng666/Battle-of-Jutland/blob/main/docs/模型导出.md)。
