"""Bundle only indexed GLBs and verify the extracted stream (Python 3)."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
import io
import json
import tarfile

root = Path(__file__).resolve().parents[1]
models = root / 'output/models'
out = root / 'output/model-packs'
out.mkdir(exist_ok=True)
index = json.loads((models / 'index.json').read_text('utf8'))
roster = index['models']
assert all(index['ships'][ship]['model'] in roster for ship in index['ships'])


def bundle(pair):
    dest, entries = pair
    manifest = {}
    with tarfile.open(dest, 'w:xz', preset=5) as archive:
        for rec in entries:
            path = rec['file']
            assert (models / path).resolve().is_relative_to(models.resolve())
            data = (models / path).read_bytes()
            assert len(data) == rec['bytes'] and sha256(data).hexdigest() == rec['sha256']
            info = tarfile.TarInfo(path)
            info.size = len(data)
            info.mode = 0o644
            archive.addfile(info, io.BytesIO(data))
            manifest[path] = rec['sha256']
    with tarfile.open(dest, 'r:xz') as archive:
        for info in archive:
            assert info.isfile()
            assert sha256(archive.extractfile(info).read()).hexdigest() == manifest.pop(info.name)
    assert not manifest and dest.stat().st_size < 48_000_000
    print(dest.name, len(entries), dest.stat().st_size, flush=True)


todo = {}
mapping = {}
for edition, limit in [('original', 140_000_000), ('optimised', 41_000_000), ('medium', 41_000_000)]:
    for country in ['GB', 'DE', 'DK']:
        selected = [rec[edition] for name, rec in roster.items() if index['ships'][name]['country'] == country]
        part = 0
        total = 0
        for rec in selected:
            if not total or total + rec['bytes'] > limit:
                part += 1
                dest = out / f'{edition}-{country}-{part:02}.tar.xz'
                todo[dest] = []
                total = 0
            todo[dest].append(rec)
            total += rec['bytes']
            mapping[rec['file']] = dest.name
assert len(mapping) == len(roster) * 3
with ThreadPoolExecutor(max_workers=3) as workers:
    list(workers.map(bundle, todo.items()))
(out / 'index.json').write_bytes((models / 'index.json').read_bytes())
(out / 'packs.json').write_bytes((json.dumps(mapping, indent=2) + '\n').encode())
files = sorted([*todo, out / 'index.json', out / 'packs.json'])
(out / 'SHA256SUMS').write_bytes(''.join(f'{sha256(p.read_bytes()).hexdigest()}  {p.name}\n' for p in files).encode())
print(len(todo), 'packs verified', len(mapping), 'GLBs', sum(d.stat().st_size for d in todo))

