"""Make an offline viewer, including credits but excluding local research files."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import subprocess
import sys

base = Path(__file__).resolve().parents[1]
tag = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'
revision = subprocess.check_output(['git', 'rev-parse', '--verify', tag+'^{commit}'], cwd=base, text=True).strip()
dist = base / 'dist'
assert (dist / 'index.html').is_file(), 'Run npm run build first'
out = base / 'output' / 'releases'
out.mkdir(parents=True, exist_ok=True)
dest = out / ('Jutland-' + revision[:7] + '.zip')
licenses = ('three', 'lucide', '@fontsource-variable/cinzel', '@fontsource-variable/noto-serif-sc', '@fontsource/ibm-plex-mono')
doc = f"""日德兰海战 · 本地展览

请先解压全部文件。需要 Node.js 22 或更新版本，以及支持 WebGL 2 的桌面浏览器。
Windows 用户双击「启动展览.cmd」。保留启动窗口，观看结束后可关闭窗口。
其他系统在解压目录运行 node tools/serve.mjs，访问 http://127.0.0.1:1918/ 。
无需安装 npm 依赖或联网加载模型。只有打开史料原文链接时需要网络。
遇到显卡兼容问题，可在页面地址末尾添加 ?chartOnly=1 使用海图。

空格播放或暂停。点击「从序章观看」回到最早部署。C 选择章节，I 展开舰艇资料。
三维视角中左键点舰名或舰体飞近并跟随，右键点选查档。海图上单击查档。
+ 和 − 调整导览节奏或手动倍率。0 恢复默认导览速度。调速保持当前镜头。
导演视角中拖动鼠标绕舰观察，镜头仍会自动切舰。WASD 直接进入自由观察并移动。
R 恢复导演或重置取景，T 进入海图，L 设置轨迹和标注。
H 隐藏界面，M 静音。讲解以中文字幕呈现。

全部时间为 GMT。航迹、配对与弹着含推演成分，请在「史料考证」中核查。
对应网页源码 https://github.com/MarsZheng666/Battle-of-Jutland/tree/{revision}
照片出处和第三方许可随附。环境贴图来自 Poly Haven (CC0)，海岸线据 Natural Earth。
"""
assets = {p.relative_to(base).as_posix(): p for p in dist.rglob('*') if p.is_file()}
for name in ('tools/serve.mjs', '启动展览.cmd', 'docs/影像许可.md'):
    assets[name] = base / name
for package in licenses:
    assets['licenses/' + package.split('/')[-1] + '.txt'] = base / 'node_modules' / package / 'LICENSE'
with ZipFile(dest, 'w', compression=ZIP_DEFLATED, compresslevel=6) as archive:
    for name, file in sorted(assets.items()):
        assert file.resolve().is_relative_to(base)
        archive.write(file, 'Jutland/' + name)
    archive.writestr('Jutland/阅读说明.txt', doc.encode('utf-8-sig'))
with ZipFile(dest) as archive:
    assert archive.testzip() is None
    assert len(archive.namelist()) == len(assets)+1
    for name, file in assets.items():
        assert archive.read('Jutland/' + name) == file.read_bytes()
print(dest.name, dest.stat().st_size, 'bytes SHA256', sha256(dest.read_bytes()).hexdigest())
