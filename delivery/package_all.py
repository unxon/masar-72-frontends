#!/usr/bin/env python3
"""Validate and package all 72 standalone frontend folders."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import csv, re

ROOT = Path(__file__).resolve().parent.parent
DELIVERY = ROOT / 'delivery'
INDIVIDUAL = DELIVERY / 'individual-zips'
MASTER = DELIVERY / 'masar-72-complete.zip'
INDIVIDUAL.mkdir(parents=True, exist_ok=True)
for old in INDIVIDUAL.glob('*.zip'):
    old.unlink()
projects = sorted((p for p in ROOT.iterdir() if p.is_dir() and re.match(r'^\d{2}-', p.name)), key=lambda p: int(p.name[:2]))
assert [int(p.name[:2]) for p in projects] == list(range(1, 73)), 'Project folders must be numbered 01–72 with no gaps.'
rows = []
for folder in projects:
    num = int(folder.name[:2])
    slug = folder.name[3:]
    readme = (folder / 'README.md').read_text(encoding='utf-8')
    title = next((line[2:].strip() for line in readme.splitlines() if line.startswith('# ')), folder.name)
    stack = 'React + TypeScript + Vite' if num == 1 else 'HTML + CSS + JavaScript'
    required = ['index.html', 'package.json', 'src/main.tsx', 'src/app/App.tsx', 'src/api/projectApi.ts', 'README.md'] if num == 1 else ['index.html', 'styles.css', 'app.js', 'api.js', 'README.md']
    missing = [x for x in required if not (folder / x).is_file() or (folder / x).stat().st_size == 0]
    if missing:
        raise RuntimeError(f'{folder.name}: missing {missing}')
    filename = folder.name + '.zip'
    rows.append({'id': f'{num:02d}', 'slug': slug, 'project': title, 'stack': stack, 'zip': f'individual-zips/{filename}'})
    archive_path = INDIVIDUAL / filename
    with ZipFile(archive_path, 'w', ZIP_DEFLATED, compresslevel=8) as archive:
        for file in sorted(folder.rglob('*')):
            if not file.is_file():
                continue
            rel = file.relative_to(folder)
            if any(part in {'node_modules', '.git', 'dist'} for part in rel.parts) or rel.name.endswith('.tsbuildinfo') or rel.name == '.env':
                continue
            archive.write(file, rel.as_posix())
    with ZipFile(archive_path) as archive:
        if archive.testzip():
            raise RuntimeError(f'Corrupt archive: {archive_path}')
with (DELIVERY / 'manifest.csv').open('w', encoding='utf-8-sig', newline='') as file:
    writer = csv.DictWriter(file, fieldnames=['id', 'slug', 'project', 'stack', 'zip'])
    writer.writeheader()
    writer.writerows(rows)
downloads = ['# روابط تنزيل المشاريع الـ72', '', 'كل رابط يؤدي إلى أرشيف ZIP مستقل لمشروع واحد.', '']
for row in rows:
    target = row['zip'].replace(' ', '%20')
    downloads.append(f"- [{row['id']} — {row['project']}]({target})")
(DELIVERY / 'DOWNLOADS.md').write_text('\n'.join(downloads) + '\n', encoding='utf-8')
if MASTER.exists():
    MASTER.unlink()
with ZipFile(MASTER, 'w', ZIP_DEFLATED, compresslevel=8) as archive:
    archive.write(ROOT / 'README.md', 'README.md')
    for name in ['STATUS.md', 'DOWNLOADS.md', 'manifest.csv', 'generate_remaining.py', 'package_all.py']:
        archive.write(DELIVERY / name, name)
    for file in sorted(INDIVIDUAL.glob('*.zip')):
        archive.write(file, f'individual-zips/{file.name}')
with ZipFile(MASTER) as archive:
    if archive.testzip():
        raise RuntimeError('Master ZIP failed integrity check.')
    nested = [x for x in archive.namelist() if re.fullmatch(r'individual-zips/\d{2}-[^/]+\.zip', x)]
    assert len(nested) == 72, f'Expected 72 project archives, found {len(nested)}.'
print(f'Validated and packaged {len(rows)} projects into {len(nested)} individual ZIP files.')
print(f'Master archive: {MASTER} ({MASTER.stat().st_size:,} bytes)')
print(f'Manifest: {DELIVERY / "manifest.csv"}')
