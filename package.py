from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
dist=Path('dist')
with ZipFile(dist/'Firstfolio-Source.zip','w',compression=ZIP_DEFLATED,compresslevel=9) as z:
    for f in sorted(dist.rglob('*')):
        if f.is_file() and f.suffix!='.zip':
            z.write(f,'Firstfolio/'+str(f.relative_to(dist)))
    for f in ['test.cjs','README.md']:
        z.write(f,'Firstfolio/'+f)
