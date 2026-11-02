#!/usr/bin/env python3
"""Bundle commit-pinned game artwork. No API, package dependency or publication."""
import argparse
import concurrent.futures
import hashlib
import json
from pathlib import Path
import urllib.request

from deadlock_data import parse_kv3

ROOT = Path(__file__).resolve().parents[1]
REPOSITORY = '0xThiagoAmaral/deadlock-open-assets'
REVISION = '26717892fd7e6b78f3e75a41f3ad5eea494b456d'
# Game codenames differ from the portrait filenames in the extracted art catalog.
HERO_NAMES = {
    'atlas': 'abrams', 'fencer': 'apollo', 'punkgoat': 'billy', 'nano': 'calico',
    'orion': 'grey_talon', 'astro': 'holliday', 'inferno': 'infernus', 'tengu': 'ivy',
    'ghost': 'lady_geist', 'forge': 'engineer', 'krill': 'mo_and_krill',
    'chrono': 'paradox', 'synth': 'pocket', 'familiar': 'rem', 'gigawatt': 'seven',
    'werewolf': 'silver', 'magician': 'sinclair', 'priest': 'venator',
    'frank': 'victor', 'hornet': 'vindicta', 'viper': 'kali', 'bookworm': 'paige',
}


def fetch(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'DeadlockBreakpointPlanner/1'})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--revision', default=REVISION, help='Full artwork repository commit')
    args = parser.parse_args()
    if len(args.revision) != 40 or any(c not in '0123456789abcdef' for c in args.revision):
        parser.error('Artwork revision must be a full lowercase commit SHA')
    data = json.loads((ROOT / 'src/data/deadlock.json').read_text())
    game_revision = data['source']['revision']
    cache = ROOT / '.tools/deadlock-cache' / game_revision
    cache.mkdir(parents=True, exist_ok=True)
    raw = cache / 'abilities.vdata'
    if not raw.exists():
        raw.write_bytes(fetch(f'https://raw.githubusercontent.com/SteamTracking/GameTracking-Deadlock/{game_revision}/game/citadel/pak01_dir/scripts/abilities.vdata'))
    definitions = parse_kv3(raw.read_text(encoding='utf-8-sig'))
    catalog = json.loads(fetch(f'https://raw.githubusercontent.com/{REPOSITORY}/{args.revision}/manifests/images.json'))
    manifest_path = ROOT / 'src/data/deadlock-art.json'
    previous = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
    manifest = {'source': {'repository': f'https://github.com/{REPOSITORY}',
                          'revision': args.revision, 'gameRevision': game_revision},
                'heroes': {}, 'abilities': {}, 'items': {}, 'missing': [], 'sha256': {}}
    downloads = []

    def add(kind, key, source):
        if not source:
            manifest['missing'].append(f'{kind}/{key}')
            return
        if not source.startswith('images/deadlock/') or '..' in source or not source.endswith('.png'):
            raise ValueError(f'Unexpected artwork path: {source}')
        target = f'images/deadlock/{kind}/{key}.png'
        manifest[kind][key] = target
        downloads.append((source, target))

    def icon(kind, row, field):
        filename = definitions[row['key']].get(field, '').rsplit('/', 1)[-1].rsplit('.', 1)[0]
        return catalog[kind].get(filename)

    for hero in data['heroes']:
        name = hero['key'].removeprefix('hero_')
        portraits = catalog['heroes'].get(HERO_NAMES.get(name, name), {})
        add('heroes', hero['key'], portraits.get('path_sm') or portraits.get('path_mm'))
        for ability in hero['abilities']:
            add('abilities', ability['key'], icon('abilities', ability, 'm_strAbilityImage'))
    for item in data['items']:
        add('items', item['key'], icon('items', item, 'm_strShopIconLarge'))

    def download(entry):
        source, target = entry
        destination = ROOT / 'public' / target
        old_hash = previous.get('sha256', {}).get(target)
        body = destination.read_bytes() if destination.exists() else b''
        if previous.get('source', {}).get('revision') != args.revision or hashlib.sha256(body).hexdigest() != old_hash:
            body = fetch(f'https://media.githubusercontent.com/media/{REPOSITORY}/{args.revision}/{source}')
        if not body.startswith(b'\x89PNG\r\n\x1a\n') or len(body) > 4_000_000:
            raise ValueError(f'Invalid or oversized image: {source}')
        destination.parent.mkdir(parents=True, exist_ok=True)
        if not destination.exists() or destination.read_bytes() != body:
            temporary = destination.with_suffix('.png.tmp')
            temporary.write_bytes(body)
            temporary.replace(destination)
        return target, hashlib.sha256(body).hexdigest()

    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
        manifest['sha256'] = dict(executor.map(download, downloads))
    temporary = manifest_path.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(manifest, indent=2) + '\n')
    temporary.replace(manifest_path)
    # Remove only assets previously managed by this manifest, after a successful refresh.
    for target in previous.get('sha256', {}).keys() - manifest['sha256'].keys():
        if target.startswith('images/deadlock/') and '..' not in target:
            (ROOT / 'public' / target).unlink(missing_ok=True)
    print(f"Bundled {len(downloads)} images. {len(manifest['missing'])} unavailable images use UI fallbacks.")
    for key in manifest['missing']:
        print(f'  Missing: {key}')


if __name__ == '__main__':
    main()
