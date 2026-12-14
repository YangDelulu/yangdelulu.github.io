#!/usr/bin/env python3
"""Refresh the checked-in Dota snapshot; requires Python 3, no packages or keys."""
import argparse
import concurrent.futures
import datetime
import hashlib
import json
import pathlib
import re
import time
import sys
import shutil
import subprocess
import urllib.request

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import dota_update
from game_source import github_revision

ROOT = pathlib.Path(__file__).resolve().parents[1]
VALVE = 'https://www.dota2.com/datafeed/'
CACHE = ROOT / '.tools/dota-cache'
CACHE.mkdir(parents=True, exist_ok=True)


def fetch(url, refresh=False):
    # A short-lived local cache makes interrupted refreshes inexpensive to resume.
    path = CACHE / (hashlib.sha256(url.encode()).hexdigest() + '.json')
    if not refresh and path.exists() and time.time() - path.stat().st_mtime < 3600:
        return json.loads(path.read_text())
    for attempt in range(4):
        try:
            request = urllib.request.Request(url, headers={'User-Agent': 'DotaItemCalculator/1.0'})
            with urllib.request.urlopen(request, timeout=40) as response:
                text = response.read().decode()
            result = json.loads(text) if not url.endswith('.txt') else text
            path.write_text(json.dumps(result))
            return result
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)


def vdf(text):
    tokens = re.findall(r'"(?:\\.|[^"\\])*"|//[^\n]*|[{}]', text)
    stream = iter(t[1:-1] if t.startswith('"') else t for t in tokens if not t.startswith('//'))

    def block(nested=False):
        result = {}
        for key in stream:
            if key == '}':
                if not nested:
                    raise ValueError('Unexpected closing brace in game definitions')
                return result
            value = next(stream)
            result[key] = block(True) if value == '{' else value
        if nested:
            raise ValueError('Incomplete game definition block')
        return result
    return block()


def numeric(value):
    result = float(value)
    if not (-1e9 < result < 1e9):
        raise ValueError('Invalid numeric data')
    return result


def ability_definition(key, definitions, visiting=()):
    """Resolve explicit VDF inheritance without adding unlisted/deprecated skills."""
    if key in visiting:
        raise ValueError(f'Circular ability inheritance: {key}')
    own = definitions.get(key, {})
    if not isinstance(own, dict):
        return {}
    parent = ability_definition(own['_base'], definitions, (*visiting, key)) if '_base' in own else {}
    values = {**parent.get('AbilityValues', {})}
    for field, value in own.get('AbilityValues', {}).items():
        if isinstance(value, dict) and isinstance(values.get(field), dict):
            values[field] = {**values[field], **value}
        else:
            values[field] = value
    return {**parent, **own, 'AbilityValues': values}


def ability(a, raw=None):
    raw = raw or {}
    specials = a.get('special_values', [])
    values = {s['name']: s['values_float'] for s in specials}
    ultimate = a.get('type', 0) == 1
    # Meepo's 7.41 rework uses dynamic specials; the feed's outer rank metadata is stale.
    dynamic_rank = a['name'] == 'meepo_divided_we_stand'
    return {'id': a.get('id'), 'key': a['name'], 'name': a['name_loc'], 'description': a['desc_loc'],
            'notes': a.get('notes_loc', []), 'shardDescription': a.get('shard_loc', ''),
            'scepterDescription': a.get('scepter_loc', ''),
            'maxLevel': int(values['max_level'][0]) if dynamic_rank else a.get('max_level', int(raw.get('MaxLevel', 3 if ultimate else 4))),
            'requiredLevel': int(values['required_level'][0]) if dynamic_rank else int(raw.get('RequiredLevel', 6 if ultimate else 1)),
            'levelsBetweenUpgrades': int(values['levels_between_upgrades'][0]) if dynamic_rank else int(raw.get('LevelsBetweenUpgrades', 6 if ultimate else 2)),
            'type': a.get('type', 0), 'innate': a.get('ability_is_innate', False),
            'grantedByScepter': a.get('ability_is_granted_by_scepter', False),
            'grantedByShard': a.get('ability_is_granted_by_shard', False),
            'hasScepter': a.get('ability_has_scepter', False), 'hasShard': a.get('ability_has_shard', False),
            'behavior': raw.get('AbilityBehavior', ''), 'linkedAbility': raw.get('LinkedAbility', ''),
            'dependentOnAbility': raw.get('DependentOnAbility', ''),
            'cooldowns': a.get('cooldowns', []), 'durations': a.get('durations', []),
            'damageType': a.get('damage', 0), 'damages': a.get('damages', []),
            'values': values,
            'valueMeta': {s['name']: {'heading': s.get('heading_loc', ''), 'percentage': s.get('is_percentage', False)}
                          for s in specials if s.get('heading_loc') or s.get('is_percentage')},
            'shardValues': {s['name']: s['values_shard'] for s in specials if s.get('values_shard')},
            'scepterValues': {s['name']: s['values_scepter'] for s in specials if s.get('values_scepter')},
            'bonuses': {s['name']: s['bonuses'] for s in specials if s.get('bonuses')},
            # Preserve operations and level indices that the public feed normalizes away.
            'rawValues': raw.get('AbilityValues', {})}


def hero_record(h, extra, base, common):
    definitions = {**common, **extra.get('AbilityDefinitions', {})}
    attributes = ability_definition('special_bonus_attributes', definitions)
    return {'id': h['id'], 'key': h['name'].removeprefix('npc_dota_hero_'), 'name': h['name_loc'],
            'primary': h['primary_attr'], 'ranged': h['attack_capability'] == 2,
            'attributes': [h['str_base'], h['agi_base'], h['int_base']],
            'gains': [h['str_gain'], h['agi_gain'], h['int_gain']],
            'damageMin': h['damage_min'], 'damageMax': h['damage_max'], 'bat': h['attack_rate'],
            'baseDamageMin': numeric(extra.get('AttackDamageMin', base['AttackDamageMin'])),
            'baseDamageMax': numeric(extra.get('AttackDamageMax', base['AttackDamageMax'])),
            'baseAttackSpeed': numeric(extra.get('BaseAttackSpeed', base['BaseAttackSpeed'])),
            'baseArmor': numeric(extra.get('ArmorPhysical', base.get('ArmorPhysical', -1))),
            'baseMovementSpeed': numeric(extra.get('MovementSpeed', base.get('MovementSpeed', 300))),
            'baseHealth': numeric(extra.get('StatusHealth', base.get('StatusHealth', 120))),
            'baseMana': numeric(extra.get('StatusMana', base.get('StatusMana', 75))),
            'attackPoint': numeric(extra.get('AttackAnimationPoint', base.get('AttackAnimationPoint', 0))),
            'projectileSpeed': numeric(extra.get('ProjectileSpeed', base.get('ProjectileSpeed', 0))),
            'attackRange': h['attack_range'], 'facets': h.get('facets', []),
            'abilities': [ability(a, ability_definition(a['name'], definitions)) for a in h['abilities']],
            'talents': [{**ability(a, ability_definition(a['name'], definitions)), 'unlockLevel': 10 + (index // 2) * 5}
                        for index, a in enumerate(h['talents'])],
            'attributeSkill': {'key': 'special_bonus_attributes',
                               'maxLevel': int(attributes.get('MaxLevel', 7)),
                               'requiredLevel': int(attributes.get('RequiredLevel', 2)),
                               'rawValues': attributes.get('AbilityValues', {})}}


def main(heroes_only=False, audit_only=False, report_path=None, stage_review=False):
    output = ROOT / 'src/data/dota.json'
    previous = json.loads(output.read_text()) if output.exists() else None
    if heroes_only and previous is None:
        raise ValueError('--heroes-only requires an existing snapshot')
    commit = previous['supplementCommit'] if heroes_only else github_revision('dotabuff/d2vpkr')
    raw = f'https://raw.githubusercontent.com/dotabuff/d2vpkr/{commit}/dota/scripts/npc/'
    base = vdf(fetch(raw + 'heroes/npc_dota_hero_base.txt'))['DOTAHeroes']['npc_dota_hero_base']
    common = vdf(fetch(raw + 'npc_abilities.txt'))['DOTAAbilities']
    definitions = {} if heroes_only else vdf(fetch(raw + 'items.txt'))['DOTAAbilities']
    patches = fetch(VALVE + 'patchnoteslist?language=english')['patches']
    patch = max(patches, key=lambda p: p['patch_timestamp'])['patch_number']
    if heroes_only and patch != previous['patch']:
        raise ValueError('Patch changed; perform a full refresh instead of mixing hero and item versions')
    hero_list = fetch(VALVE + 'herolist?language=english')['result']['data']['heroes']
    item_list = [] if heroes_only else fetch(VALVE + 'itemlist?language=english')['result']['data']['itemabilities']

    def hero(entry):
        h = fetch(VALVE + f'herodata?language=english&hero_id={entry["id"]}')['result']['data']['heroes'][0]
        extra = vdf(fetch(raw + f'heroes/{h["name"]}.txt'))['DOTAHeroes'][h['name']]
        return hero_record(h, extra, base, common)

    def item(entry):
        a = fetch(VALVE + f'itemdata?language=english&item_id={entry["id"]}')['result']['data']['items'][0]
        definition = definitions[a['name']]
        recipes = []
        for value in definitions.values():
            if isinstance(value, dict) and value.get('ItemResult') == a['name']:
                requirements = value.get('ItemRequirements', {})
                for recipe in requirements.values():
                    recipes.append([s.removeprefix('item_').removesuffix('*') for s in recipe.split(';') if s])
        return {'id': a['id'], 'key': a['name'].removeprefix('item_'), 'name': a['name_loc'],
                'cost': a['item_cost'], 'description': a['desc_loc'], 'notes': a['notes_loc'],
                'values': {s['name']: s['values_float'] for s in a['special_values']},
                'recipes': recipes, 'quality': definition.get('ItemQuality', '')}

    # The Valve feed still exposes several obsolete entries removed in 7.42.
    # Keep the exclusion patch-specific so a later reintroduction is audited normally.
    retired = {'item_javelin', 'item_angels_demise', 'item_helm_of_the_overlord', 'item_revenants_brooch'} if patch in {'7.42', '7.42a'} else set()
    eligible = [e for e in item_list if e['name'] not in retired and e['name'] in definitions and
                not e['name'].startswith('item_recipe_') and
                definitions[e['name']].get('ItemPurchasable', '1') != '0' and
                definitions[e['name']].get('ItemObsolete', '0') != '1' and
                numeric(definitions[e['name']].get('ItemCost', 0)) > 0]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        heroes = list(pool.map(hero, hero_list))
        print(f'Fetched {len(heroes)} heroes', flush=True)
        items = previous['items'] if heroes_only else list(pool.map(item, eligible))
        items = [i for i in items if i['name'] and i['cost'] > 0]
        print(f'Fetched {len(items)} shop items', flush=True)
    if len(heroes) < 120 or len(items) < 150:
        raise ValueError('Incomplete snapshot; previous file retained')
    for records in (heroes, items):
        if any(len({row[field] for row in records}) != len(records) for field in ('id', 'key')):
            raise ValueError('Duplicate catalog identifiers; previous file retained')
    for h in heroes:
        assert h['bat'] > 0 and h['baseAttackSpeed'] > 0 and len(h['attributes']) == 3
    for i in items:
        assert i['cost'] > 0 and i['key'] and i['name']
    snapshot = {'schemaVersion': 1, 'patch': patch,
                'fetchedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
                'source': VALVE, 'supplementCommit': commit,
                'supplementPurpose': 'Raw base attack damage/speed, ability metadata and scaling, shop eligibility, recipes',
                'heroes': sorted(heroes, key=lambda h: h['name']),
                'items': sorted(items, key=lambda i: i['name'])}
    # Reject a patch rollover during fetching rather than mix two live versions.
    end_patches = fetch(VALVE + 'patchnoteslist?language=english', refresh=True)['patches']
    if max(end_patches, key=lambda p: p['patch_timestamp'])['patch_number'] != patch:
        raise ValueError('Patch changed during refresh; previous snapshot retained. Retry the import.')
    documents, failures = fetch_patch_history(previous, snapshot, patches)
    report = dota_update.audit(previous, snapshot, documents, failures)
    snapshot['maintenance'] = {'schemaVersion': 1, 'issues': report['issues']}
    snapshot['compatibility'] = dota_update.retain_compatible_data(previous, snapshot)
    write_report(report, report_path)
    return save_snapshot(output, snapshot, report, audit_only, stage_review)


def save_snapshot(output, snapshot, report, audit_only=False, stage_review=False):
    if report['pending'] and not stage_review:
        print('Snapshot retained. Use --stage-review only in a local review checkout.')
    elif not audit_only:
        atomic_json(output, snapshot)
        print(f"Wrote {output.name} ({output.stat().st_size:,} bytes), patch {snapshot['patch']}")
    else:
        print('Audit only: snapshot retained')
    return 2 if report['pending'] else 0


def atomic_json(path, value):
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n')
    temporary.replace(path)


def fetch_patch_history(previous, current, patches, requested=None):
    documents, failures = [], []
    try:
        versions = requested if requested is not None else dota_update.patch_sequence(patches, (previous or {}).get('patch'), current['patch'])
    except (ValueError, KeyError, TypeError) as error:
        versions = []
        failures.append(dota_update.issue('global', None, 'patch-history', '', (previous or {}).get('patch'), current['patch'], str(error)))
    for version in versions:
        try:
            document = fetch(VALVE + f'patchnotes?version={version}&language=english')
            if document.get('patch_number') != version or document.get('success') is False:
                raise ValueError('Patch feed did not return the requested version')
            documents.append(document)
        except Exception as error:
            failures.append(dota_update.issue('global', None, 'patch-fetch', version, None, version, f'Patch notes unavailable: {error}'))
    return documents, failures


def write_report(report, path=None):
    path = pathlib.Path(path) if path else ROOT / '.context/dota-update-report.json'
    path.parent.mkdir(parents=True, exist_ok=True)
    atomic_json(path, report)
    path.with_suffix('.md').write_text(dota_update.markdown(report))
    print(f"Update audit: {report['summary']['automatic']} automatic changes, {report['pending']} pending review. Report: {path}")


def cli():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--heroes-only', action='store_true', help='Retain item data and pinned supplement commit; reject patch changes')
    parser.add_argument('--audit-only', action='store_true', help='Write the update report without replacing the snapshot')
    parser.add_argument('--stage-review', action='store_true', help='Install a flagged candidate locally for manual adapter work')
    parser.add_argument('--candidate', type=pathlib.Path, help='Audit a saved candidate snapshot offline; does not install it')
    parser.add_argument('--patch-notes', type=pathlib.Path, action='append', default=[], help='Saved patch-note JSON for --candidate (repeatable)')
    parser.add_argument('--audit-patch', action='append', default=[], help='Recheck historical patch notes against the current snapshot without installing data')
    parser.add_argument('--report', type=pathlib.Path, help='Report JSON path; defaults to .context/dota-update-report.json')
    parser.add_argument('--acknowledge', action='append', default=[], metavar='ISSUE_ID', help='Mark a specific current snapshot finding reviewed; does not change formula fingerprints')
    parser.add_argument('--reason', help='Required validation explanation for --acknowledge or --promote-hero')
    parser.add_argument('--promote-hero', action='append', default=[], metavar='HERO_KEY', help='Use current data after manual adapter/fingerprint validation; pending findings must be acknowledged first')
    args = parser.parse_args()
    if args.stage_review and (args.audit_only or args.candidate or args.audit_patch or args.acknowledge or args.promote_hero):
        parser.error('--stage-review requires a live refresh without --audit-only')
    output = ROOT / 'src/data/dota.json'
    if sum(bool(v) for v in (args.candidate, args.audit_patch, args.acknowledge, args.promote_hero)) > 1:
        parser.error('Choose only one of --candidate, --audit-patch, --acknowledge or --promote-hero')
    if args.patch_notes and not args.candidate:
        parser.error('--patch-notes requires --candidate')
    if args.reason and not (args.acknowledge or args.promote_hero):
        parser.error('--reason requires --acknowledge or --promote-hero')
    if args.candidate or args.audit_patch or args.acknowledge or args.promote_hero:
        previous = json.loads(output.read_text())
        if args.promote_hero:
            if args.audit_only:
                parser.error('--promote-hero cannot be combined with --audit-only')
            node = ROOT / '.tools/node/bin/node'
            node = str(node) if node.exists() else shutil.which('node')
            if not node:
                raise ValueError('Node and project dependencies are required to verify formula fingerprints before promotion')
            subprocess.run([node, str(ROOT / 'scripts/check-dota-coverage.mjs'), *args.promote_hero], check=True, cwd=ROOT)
            dota_update.promote_heroes(previous, args.promote_hero, args.reason)
            atomic_json(output, previous)
            report = dota_update.audit(previous, previous)
        elif args.acknowledge:
            if args.audit_only:
                parser.error('--acknowledge cannot be combined with --audit-only')
            dota_update.acknowledge(previous, args.acknowledge, args.reason)
            atomic_json(output, previous)
            report = dota_update.audit(previous, previous)
        elif args.candidate:
            candidate = json.loads(args.candidate.read_text())
            documents = []
            for path in args.patch_notes:
                doc = json.loads(path.read_text())
                documents.extend(doc if isinstance(doc, list) else [doc])
            failures = []
            if previous['patch'] != candidate['patch']:
                # Offline mode cannot prove a complete version interval from arbitrary files.
                failures.append(dota_update.issue('global', None, 'offline-history', '', previous['patch'], candidate['patch'], 'Offline candidate: verify complete intervening patch history with the online refresh.'))
            report = dota_update.audit(previous, candidate, documents, failures)
        else:
            documents, failures = fetch_patch_history(previous, previous, [], requested=args.audit_patch)
            report = dota_update.audit(previous, previous, documents, failures)
        write_report(report, args.report)
        return 2 if report['pending'] else 0
    return main(args.heroes_only, args.audit_only, args.report, args.stage_review)


if __name__ == '__main__':
    sys.exit(cli())
