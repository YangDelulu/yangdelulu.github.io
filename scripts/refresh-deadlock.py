#!/usr/bin/env python3
"""Import commit-pinned Valve definitions. Never commits, pushes or deploys."""
import argparse
import concurrent.futures
import datetime
import hashlib
import json
import math
from pathlib import Path
import re
import sys
import urllib.request

from deadlock_data import localization, number, parse_kv3, plain
from game_source import github_revision

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'src/data/deadlock.json'
REPO = 'SteamTracking/GameTracking-Deadlock'
GAME = 'game/citadel/'
FILES = {name: GAME + 'pak01_dir/scripts/' + name + '.vdata'
         for name in ('heroes', 'abilities', 'generic_data')}
FILES.update({name: GAME + f'resource/localization/{name}/{name}_english.txt'
              for name in ('citadel_heroes', 'citadel_mods', 'citadel_attributes',
                           'citadel_gc_hero_names', 'citadel_gc_mod_names', 'citadel_main')})
FILES['convars'] = 'DumpSource2/convars.txt'
CATEGORIES = {'EItemSlotType_WeaponMod': 'weapon', 'EItemSlotType_Armor': 'vitality', 'EItemSlotType_Tech': 'spirit'}


def fetch(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'DeadlockBreakpointPlanner/1'})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read().decode('utf-8-sig')


def label(key, loc):
    return plain(loc.get(key.lower() + '_label', re.sub(r'(?<=[a-z])(?=[A-Z])', ' ', key)))


def standard_shop_item(item):
    if not isinstance(item, dict) or item.get('m_eAbilityType') != 'EAbilityType_Item':
        return False
    if item.get('_not_pickable') or item.get('m_bDisabled') or item.get('m_bNotPurchasable'):
        return False
    # Christmas Broker offers also carry regular shop tiers and slot types.
    return item.get('m_eChristmasBrokerTier') not in {'EModTier_1', 'EModTier_2', 'EModTier_3', 'EModTier_4'}


def normalize(raw, revision):
    heroes = parse_kv3(raw['heroes'])
    abilities = parse_kv3(raw['abilities'])
    generic = parse_kv3(raw['generic_data'])
    loc = {}
    for name, text in raw.items():
        if name.startswith('citadel_'):
            loc.update(localization(text))
    findings = []

    def display(definition, key, suffix):
        prop = definition.get('m_mapAbilityProperties', {}).get(key, {})
        token = prop.get('m_strLocTokenOverride', '').lower()
        fallback = label(key, loc) if suffix == '_label' else loc.get(key.lower() + suffix, '')
        return plain(loc.get(token + suffix, fallback) if token else fallback)

    def properties(definition):
        return {k: {'value': number(p.get('m_strValue')), 'raw': str(p.get('m_strValue', '')),
                    'label': display(definition, k, '_label'), 'unit': display(definition, k, '_postfix'),
                    'modifier': p.get('m_eProvidedPropertyType', ''),
                    'scale': p.get('m_subclassScaleFunction', {})}
                for k, p in definition.get('m_mapAbilityProperties', {}).items()}

    def upgrades(definition):
        return [[{'property': u.get('m_strPropertyName', ''), 'label': display(definition, u.get('m_strPropertyName', ''), '_label'),
                  'value': number(u.get('m_strBonus')), 'raw': str(u.get('m_strBonus', '')),
                  'type': u.get('m_eUpgradeType', 'EAddToValue'), 'stat': u.get('m_eScaleStatFilter', '')}
                 for u in tier.get('m_vecPropertyUpgrades', [])]
                for tier in definition.get('m_vecAbilityUpgrades', [])]

    result_heroes = []
    for key, hero in heroes.items():
        if not isinstance(hero, dict) or hero.get('m_eHeroDevelopmentState') != 'EHeroDevState_Release' or hero.get('m_bDisabled'):
            continue
        name = loc.get(key + ':n')
        if not name:
            raise ValueError(f'Missing hero name: {key}')
        slots = hero['m_mapBoundAbilities']
        skills = []
        for slot in range(1, 5):
            ability_key = slots[f'ESlot_Signature_{slot}']
            ability = abilities[ability_key]
            tiers = upgrades(ability)
            if len(tiers) != 3:
                raise ValueError(f'Unknown ability tier structure: {ability_key}')
            skills.append({'key': ability_key, 'name': loc.get(ability_key, ability_key),
                           'properties': properties(ability), 'upgrades': tiers})
        weapon = abilities[slots['ESlot_Weapon_Primary']].get('m_mapWeaponInfos', {}).get('primary', {})
        levels = [{'level': int(level), 'souls': v['m_unRequiredGold'],
                   'ap': v.get('m_mapBonusCurrencies', {}).get('EAbilityPoints', 0),
                   'unlocks': v.get('m_mapBonusCurrencies', {}).get('EAbilityUnlocks', 0),
                   'boon': int(v.get('m_bUseStandardUpgrade', False))}
                  for level, v in hero['m_mapLevelInfo'].items()]
        if any(v.get('m_mapLevelUpUpgrades') for v in hero['m_mapLevelInfo'].values()):
            raise ValueError(f'Nonstandard level upgrades need review: {key}')
        bonuses = {CATEGORIES[cat]: [{'souls': row['nGoldThreshold'], 'bonus': row['flBonus']} for row in rows]
                   for cat, rows in hero['m_MapModCostBonuses'].items()}
        result_heroes.append({'key': key, 'id': hero['m_HeroID'], 'name': name,
                              'base': hero['m_mapStartingStats'], 'growth': hero['m_mapStandardLevelUpUpgrades'],
                              'scaling': hero['m_mapScalingStats'], 'levels': sorted(levels, key=lambda v: v['level']),
                              'bonuses': bonuses, 'abilities': skills,
                              'weapon': {k: weapon.get(k, 0) for k in ['m_flBulletDamage', 'm_iClipSize', 'm_iBullets', 'm_flCycleTime']}})
    result_items = []
    for key, item in abilities.items():
        if not standard_shop_item(item):
            continue
        tier = int(item.get('m_iItemTier', 'EModTier_0').rsplit('_', 1)[-1])
        if tier not in range(1, 5):
            continue  # Street Brawl legendary items are a different mode.
        cat = CATEGORIES.get(item.get('m_eItemSlotType'))
        if not cat or key not in loc:
            raise ValueError(f'Unrecognized shop item: {key}')
        props = properties(item)
        registered = {prop for mod in item.get('m_AutoIntrinsicModifiers', [])
                      for prop in mod.get('m_vecAutoRegisterModifierValueFromAbilityPropertyName', [])}
        intrinsic = {key: props[key] for key in sorted(registered) if key in props}
        # Only the auto-registered always-on properties are added to character stats.
        result_items.append({'key': key, 'name': plain(loc[key]), 'category': cat, 'tier': tier,
                             'cost': generic['m_nItemPricePerTier'][tier],
                             'components': item.get('m_vecComponentItems', []), 'stats': intrinsic,
                             'properties': props, 'description': plain(loc.get(key + '_desc', '')),
                             'activeDescription': plain(loc.get(key + '_active_desc', ''))})
    start = re.search(r'^citadel_player_starting_gold (\d+)', raw['convars'], re.M)
    if not start:
        raise ValueError('Missing opening wallet rule')
    result = {'schema': 1, 'source': {'repository': f'https://github.com/{REPO}', 'revision': revision,
              'retrievedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
              'files': {k: {'path': FILES[k], 'sha256': hashlib.sha256(v.encode()).hexdigest()} for k, v in raw.items()}},
              'rules': {'upgradeCosts': [1, 2, 5], 'startingWallet': int(start[1]), 'maxItems': 12,
                        'sellRefund': 0.5, 'ultimateUnlockIndex': 3},
              'heroes': sorted(result_heroes, key=lambda v: v['name']),
              'items': sorted(result_items, key=lambda v: (v['tier'], v['category'], v['name'])),
              'review': findings}
    validate(result)
    return result


def validate(data):
    if len(data['heroes']) < 20 or len(data['items']) < 80:
        raise ValueError('Incomplete catalog')
    items = {i['key']: i for i in data['items']}
    if len(items) != len(data['items']):
        raise ValueError('Duplicate item identifiers')
    if any(len({h[field] for h in data['heroes']}) != len(data['heroes']) for field in ('id', 'key')):
        raise ValueError('Duplicate hero identifiers')
    def finite(value):
        return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)
    for item in items.values():
        if not finite(item['cost']) or item['cost'] <= 0 or item['category'] not in CATEGORIES.values():
            raise ValueError('Invalid item price or category')
        for field in income_fields(item['key']):
            amount = item['properties'].get(field, {}).get('value')
            if not finite(amount) or amount < 0 or (amount == 0 and field != 'StartingGold'):
                raise ValueError(f'Invalid income field: {field}')
    def visit(key, parents):
        if key in parents:
            raise ValueError('Cyclic recipe')
        for comp in items[key]['components']:
            if comp not in items or items[comp]['cost'] >= items[key]['cost']:
                raise ValueError(f'Unknown or invalid component: {comp}')
            visit(comp, parents | {key})
    for key in items:
        visit(key, set())
    for hero in data['heroes']:
        levels = hero['levels']
        if any(not finite(v) for v in [*hero['base'].values(), *hero['growth'].values(), *hero['weapon'].values(),
                                      *(rule.get('flScale') for rule in hero['scaling'].values())]):
            raise ValueError('Invalid hero stat values')
        if min(hero['base']['EMaxHealth'], hero['weapon']['m_flBulletDamage'], hero['weapon']['m_iClipSize']) <= 0:
            raise ValueError('Missing baseline health or primary weapon stats')
        if any(not finite(row['souls']) or row['souls'] < 0 or any(not isinstance(row[k], int) or row[k] < 0 for k in ('level', 'ap', 'unlocks', 'boon')) for row in levels):
            raise ValueError('Invalid progression values')
        if levels[0]['souls'] != 0 or any(b['souls'] <= a['souls'] or b['level'] != a['level'] + 1 for a, b in zip(levels, levels[1:])):
            raise ValueError('Non-monotonic progression')
        if sum(x['unlocks'] for x in levels) != 4 or sum(x['ap'] for x in levels) != 32:
            raise ValueError('New point budgets need mechanics review')
        if set(hero['bonuses']) != set(CATEGORIES.values()):
            raise ValueError('Missing category bonus table')
        for rows in hero['bonuses'].values():
            if not rows or any(not finite(r['souls']) or not finite(r['bonus']) or r['souls'] <= 0 or r['bonus'] < 0 for r in rows):
                raise ValueError('Invalid investment values')
            if any(b['souls'] <= a['souls'] or b['bonus'] < a['bonus'] for a, b in zip(rows, rows[1:])):
                raise ValueError('Invalid investment curve')


def income_fields(key):
    return {
        'upgrade_goose_egg': ('StartingGold', 'BonusGoldPerMinute', 'ThinkRate', 'BonusBuffsPerGold'),
        'upgrade_trophy_collector': ('StackingGoldPerMinute',),
    }.get(key, ())


def signature(data):
    """Numeric fields refresh automatically; formula/shape changes need review."""
    return {'rules': data['rules'], 'heroes': {h['key']: {
        'base': sorted(h['base']),
        'scaling': {k: {field: value for field, value in v.items() if field != 'flScale'} for k, v in h['scaling'].items()},
        'growth': sorted(h['growth']), 'abilities': [{
            'key': a['key'], 'properties': {k: {'unit': p['unit'], 'scaleFields': sorted(p['scale']), 'scale': {s: v for s, v in p['scale'].items()
                if isinstance(v, bool) or not isinstance(v, (int, float))}, 'numeric': p['value'] is not None}
                for k, p in a['properties'].items()},
            'upgrades': [[(u['property'], u['type'], u['stat'], u['value'] is not None) for u in t] for t in a['upgrades']]}
            for a in h['abilities']]} for h in data['heroes']},
        'items': {i['key']: {'category': i['category'],
                  'stats': {k: (p['modifier'], p['value'] is not None, p['scale']) for k, p in i['stats'].items()},
                  'incomeProperties': {k: {'numeric': i['properties'][k]['value'] is not None,
                                            'scale': i['properties'][k]['scale']}
                                       for k in income_fields(i['key']) if k in i['properties']}}
                  for i in data['items']}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--offline', type=Path, help='Read a previously fetched source directory')
    parser.add_argument('--revision', help='Pinned 40-character Git revision')
    parser.add_argument('--check', action='store_true', help='Report only; keep the bundled snapshot')
    parser.add_argument('--accept-mechanics', metavar='REASON', help='Promote after reviewing structural changes')
    parser.add_argument('--output', type=Path, default=OUTPUT)
    parser.add_argument('--report-directory', type=Path, default=ROOT / '.context/deadlock')
    args = parser.parse_args()
    revision = args.revision or github_revision(REPO)
    if not re.fullmatch('[a-f0-9]{40}', revision):
        raise ValueError('Expected an exact Git commit')
    cache = args.offline or ROOT / '.tools/deadlock-cache' / revision
    cache.mkdir(parents=True, exist_ok=True)
    def get(entry):
        name, path = entry
        local = cache / (path.rsplit('/', 1)[-1])
        if not args.offline:
            local.write_text(fetch(f'https://raw.githubusercontent.com/{REPO}/{revision}/{path}'))
        return name, local.read_text(encoding='utf-8-sig')
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
        raw = dict(executor.map(get, FILES.items()))
    data = normalize(raw, revision)
    previous = json.loads(args.output.read_text()) if args.output.exists() else None
    if previous:
        data['review'] = list(previous.get('review', []))
    structural = previous is not None and signature(data) != signature(previous)
    report = {'revision': revision, 'heroes': len(data['heroes']), 'items': len(data['items']),
              'mechanicsReviewRequired': structural, 'acceptedReason': args.accept_mechanics,
              'previousRevision': previous['source']['revision'] if previous else None}
    if previous:
        for kind in ('heroes', 'items'):
            old = {row['key']: row for row in previous[kind]}
            new = {row['key']: row for row in data[kind]}
            report[kind + 'Changes'] = {'added': sorted(new.keys() - old.keys()), 'removed': sorted(old.keys() - new.keys()),
                                       'changed': sorted(k for k in new.keys() & old.keys() if new[k] != old[k])}
    report_path = args.report_directory / 'refresh-report.json'
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, indent=2) + '\n')
    if structural:
        candidate = report_path.with_name('candidate.json')
        candidate.write_text(json.dumps(data, indent=2) + '\n')
        old_signature = report_path.with_name('previous-signature.json')
        old_signature.write_text(json.dumps(signature(previous), indent=2) + '\n')
        report_path.with_name('candidate-signature.json').write_text(json.dumps(signature(data), indent=2) + '\n')
        if not args.accept_mechanics:
            print(json.dumps(report, indent=2))
            print(f'Bundled snapshot retained. Review candidate and signature diff in {report_path.parent}.')
            return 2
    if not args.check:
        if args.accept_mechanics:
            data['review'].append({'reason': args.accept_mechanics, 'revision': revision})
        args.output.parent.mkdir(parents=True, exist_ok=True)
        temp = args.output.with_suffix('.json.tmp')
        temp.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
        temp.replace(args.output)
    print(json.dumps(report, indent=2))
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (ValueError, KeyError, OSError, IndexError, TypeError) as error:
        print(f'Deadlock refresh failed; bundled snapshot retained: {error}', file=sys.stderr)
        sys.exit(1)
