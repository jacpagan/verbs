"""Fetch pinned public reference data for an independent conjugation audit."""
import argparse
import base64
import hashlib
import io
import json
from pathlib import Path
import tarfile
import urllib.request


def download(url):
    with urllib.request.urlopen(url, timeout=60) as response:
        return response.read()


def npm(name, version, destination):
    if (destination / 'package.json').exists():
        return
    metadata = json.loads(download(f'https://registry.npmjs.org/{name}/{version}'))
    data = download(metadata['dist']['tarball'])
    algorithm, digest = metadata['dist']['integrity'].split('-', 1)
    assert base64.b64encode(hashlib.new(algorithm, data).digest()).decode() == digest
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as archive:
        for member in archive:
            if not member.isfile():
                continue
            relative = Path(member.name).relative_to('package')
            assert '..' not in relative.parts
            target = destination / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(archive.extractfile(member).read())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--reference-dir', type=Path, default=Path('/tmp/verbs-linguistic-audit'))
    root = parser.parse_args().reference_dir
    root.mkdir(parents=True, exist_ok=True)
    package = root / 'conjugate-esp/package'
    npm('@jirimracek%2fconjugate-esp', '2.3.6', package)
    npm('fast-diff', '1.2.0', package / 'node_modules/fast-diff')
    revision = 'af754685cca3713db0abc4f020f2e94467c19d85'
    hashes = {'es': 'b8617726864afed10f7667eede6323426271d7e12ac707eab3c1fcb4a3edc629',
              'fr': '6ab9e368aff2051d6f8490afe37be1a24ed32cc4d7fd8d5bbc6b1946ff1bb275'}
    for language, digest in hashes.items():
        target = root / f'pattern-{language}.txt'
        data = target.read_bytes() if target.exists() else download(
            f'https://raw.githubusercontent.com/clips/pattern/{revision}/pattern/text/{language}/{language}-verbs.txt')
        assert hashlib.sha256(data).hexdigest() == digest
        target.write_bytes(data)
    target = root / 'verbiste/verbiste-0.1.49/data/conjugation-fr.xml'
    if not target.exists():
        data = download('https://distfiles.macports.org/verbiste/verbiste-0.1.49.tar.gz')
        assert hashlib.sha256(data).hexdigest() == '4a756133c0eba27b1a8e236dae53ae17325605ba486fe6cb2eb2be9966683fa5'
        with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as archive:
            for member in archive:
                if member.name.endswith(('conjugation-fr.xml', 'verbs-fr.xml', 'COPYING')):
                    archive.extract(member, root / 'verbiste', filter='data')
    print('Pinned audit references ready:', root)


if __name__ == '__main__':
    main()
