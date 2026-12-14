"""Conservative, offline snapshot/patch-note audit used by refresh-dota.py."""
import hashlib
import html
import json
import math
import re

GENERIC_TALENT = re.compile(r'^special_bonus_(?:attack_damage|attack_speed|spell_amplify|attack_base_damage|strength|agility|intelligence|all_stats|hp|mp)_\d+(?:_\d+)?$')
NUMERIC_TEXT = re.compile(r'^[+*/=\-]?\d+(?:\.\d+)?%?$')
RISKY_VALUE = re.compile(r'(?:tick|interval|damage_type|damage_flags|attack_capability|proc_type|levelkey|levelup_interval)', re.I)
MECHANIC_NOTE = re.compile(r'\b(?:rework\w*|replac\w*|remov\w*|new (?:ability|innate|talent|facet)|no longer|now (?:also|deals|grants|applies|triggers|uses|has)|instead|damage type|pure damage|physical damage|magical damage|charges?|innate|facet|scepter|shard|talents?|stack\w*|per (?:attack|hit)|interval|tick|cooldown reset)\b', re.I)
NUMERIC_NOTE = re.compile(r'^.+? (?:increased|decreased|rescaled|changed) from [-+\d.%/ s]+ to [-+\d.%/ s]+\.?$', re.I)


def canonical(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(',', ':'), allow_nan=False)


def digest(value):
    return hashlib.sha256(canonical(value).encode()).hexdigest()[:20]


def expression_shape(value):
    """Preserve identifiers and operators; only interchangeable magnitudes disappear."""
    if isinstance(value, str):
        return ' '.join(re.sub(r'\d+(?:\.\d+)?', '#', part) if NUMERIC_TEXT.fullmatch(part) else part
                        for part in value.split())
    if isinstance(value, list):
        return [expression_shape(v) for v in value]
    if isinstance(value, dict):
        return {k: expression_shape(v) for k, v in value.items()}
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return '#'
    return value


def generic_talent(hero, talent):
    if hero['key'] in {'lina', 'windrunner'}:  # Legacy settings still bind individual talent keys/tiers.
        return False
    if not GENERIC_TALENT.fullmatch(talent['key']):
        return False
    if set(talent.get('values', {})) != {'value'} or len(talent['values']['value']) != 1:
        return False
    amount = talent['values']['value'][0]
    if isinstance(amount, bool) or not isinstance(amount, (int, float)) or not math.isfinite(amount):
        return False
    standard = {'maxLevel': 4, 'requiredLevel': 1, 'levelsBetweenUpgrades': 2, 'type': 2,
                'behavior': 'DOTA_ABILITY_BEHAVIOR_PASSIVE', 'damageType': 0,
                'cooldowns': [0], 'durations': [0], 'damages': [0, 0, 0, 0]}
    if any(k in talent and canonical(talent[k]) != canonical(value) for k, value in standard.items()):
        return False
    if any(talent.get(k) for k in ('bonuses', 'shardValues', 'scepterValues', 'description', 'notes',
                                 'scepterDescription', 'shardDescription', 'linkedAbility', 'dependentOnAbility',
                                 'grantedByScepter', 'grantedByShard', 'hasScepter', 'hasShard', 'innate')):
        return False
    raw = talent.get('rawValues', {})
    if set(raw) - {'value'}:
        return False
    value = raw.get('value', {})
    if isinstance(value, dict) and set(value) - {'value'}:
        return False
    if isinstance(value, dict):
        value = value.get('value')
    if isinstance(value, str):
        if not re.fullmatch(r'[-+]?\d+(?:\.\d+)?', value.strip()):
            return False
        value = float(value)
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        return False
    return not any(b.get('name') == talent['key'] for a in hero.get('abilities', [])
                   for bonuses in a.get('bonuses', {}).values() for b in bonuses)


def changed_leaves(before, after, path=''):
    if isinstance(before, dict) and isinstance(after, dict):
        for key in sorted(before.keys() | after.keys()):
            yield from changed_leaves(before.get(key), after.get(key), f'{path}.{key}' if path else key)
    elif before != after:
        yield path, before, after


def numeric_change(before, after):
    if isinstance(before, bool) or isinstance(after, bool):
        return False
    if isinstance(before, (int, float)) and isinstance(after, (int, float)):
        return math.isfinite(before) and math.isfinite(after)
    if isinstance(before, list) and isinstance(after, list) and len(before) == len(after):
        return all(numeric_change(a, b) for a, b in zip(before, after))
    return False


def issue(scope, key, kind, path, before, after, reason, status='needs-review', **extra):
    record = dict(scope=scope, key=key, kind=kind, path=path, before=before, after=after, reason=reason, **extra)
    return {'id': digest(record), 'status': status, **record}


def snapshot_changes(previous, current):
    changes = []
    if previous is None:
        return [issue('global', None, 'baseline', '', None, current['patch'], 'No previous snapshot exists; establish reviewed calculator coverage.')]
    for collection, scope in [('heroes', 'hero'), ('items', 'item')]:
        old = {x['key']: x for x in previous[collection]}
        new = {x['key']: x for x in current[collection]}
        for key in sorted(old.keys() | new.keys()):
            if key not in old or key not in new:
                changes.append(issue(scope, key, 'entity-added' if key in new else 'entity-removed', collection,
                                     old.get(key, {}).get('name'), new.get(key, {}).get('name'),
                                     'Roster/shop membership changed; calculator support needs review.'))
                continue
            a, b = old[key], new[key]
            ignored = {'abilities', 'talents'} if scope == 'hero' else set()
            for path, left, right in changed_leaves({k: v for k, v in a.items() if k not in ignored}, {k: v for k, v in b.items() if k not in ignored}):
                root = path.split('.')[0]
                safe = (root in {'cost', 'recipes', 'name', 'quality'} if scope == 'item' else root in {
                    'name', 'attributes', 'gains', 'damageMin', 'damageMax', 'baseDamageMin', 'baseDamageMax',
                    'bat', 'baseAttackSpeed', 'baseArmor', 'baseMovementSpeed', 'baseHealth', 'baseMana',
                    'attackPoint', 'projectileSpeed', 'attackRange'})
                if root == 'values':
                    safe = numeric_change(left, right) and not RISKY_VALUE.search(path)
                changes.append(issue(scope, key, 'data-change', path, left, right,
                                     'Updated from structured source.' if safe else 'Source structure or mechanic changed; validate its implementation.',
                                     'automatic' if safe else 'needs-review'))
            if scope != 'hero':
                continue
            for group in ('abilities', 'talents'):
                old_entries = {x['key']: x for x in a[group]}
                new_entries = {x['key']: x for x in b[group]}
                if [x['key'] for x in a[group]] != [x['key'] for x in b[group]]:
                    removed = old_entries.keys() - new_entries.keys()
                    added = new_entries.keys() - old_entries.keys()
                    safe = (group == 'talents' and key not in {'lina', 'windrunner'}
                            and len(a[group]) == len(b[group]) == 8
                            and all(generic_talent(a, old_entries[k]) for k in removed)
                            and all(generic_talent(b, new_entries[k]) for k in added))
                    changes.append(issue(scope, key, f'{group}-layout', group,
                                         [x['key'] for x in a[group]], [x['key'] for x in b[group]],
                                         'Talent layout uses supported generic effects and dynamic tiers.' if safe else 'Skills/talents added, removed or reordered; inspect adapter bindings.',
                                         'automatic' if safe else 'needs-review'))
                for ability_key in sorted(old_entries.keys() & new_entries.keys()):
                    for path, left, right in changed_leaves(old_entries[ability_key], new_entries[ability_key]):
                        root = path.split('.')[0]
                        safe = root in {'values', 'cooldowns', 'durations', 'damages', 'shardValues', 'scepterValues'} and numeric_change(left, right) and not RISKY_VALUE.search(path)
                        if root == 'rawValues':
                            safe = expression_shape(left) == expression_shape(right) and not RISKY_VALUE.search(path)
                        if root == 'bonuses' and isinstance(left, list) and isinstance(right, list):
                            safe = (len(left) == len(right) and all(
                                x.keys() == y.keys() and all(x[k] == y[k] for k in x if k != 'value')
                                and numeric_change(x.get('value'), y.get('value'))
                                for x, y in zip(left, right)))
                        if root in {'name', 'valueMeta'}:
                            safe = root == 'name' and group != 'talents'
                        if path == 'unlockLevel' and group == 'talents' and key not in {'lina', 'windrunner'}:
                            safe = True
                        if path == 'unlockLevel' and group == 'talents' and left is None:
                            index = next(i for i, entry in enumerate(a[group]) if entry['key'] == ability_key)
                            safe = right == 10 + (index // 2) * 5
                        if path == 'id' and left is None and isinstance(right, int):
                            safe = True  # Add stable feed IDs to older snapshots without changing calculations.
                        changes.append(issue(scope, key, 'ability-change', f'{group}.{ability_key}.{path}', left, right,
                                             'Existing declarative value updated.' if safe else 'Ability contract changed; validate the affected formula or control.',
                                             'automatic' if safe else 'needs-review'))
    return changes


def patch_sequence(patches, old, new):
    """Include all skipped letter and major patches, never just the newest notes."""
    ordered = sorted(patches, key=lambda p: (p['patch_timestamp'], p['patch_number']))
    versions = list(dict.fromkeys(p['patch_number'] for p in ordered))
    if old == new:
        return []
    if old not in versions or new not in versions or versions.index(old) >= versions.index(new):
        raise ValueError(f'Cannot establish complete patch history from {old} to {new}')
    return versions[versions.index(old) + 1:versions.index(new) + 1]


def supported_talent_replacement(text, old, new):
    match = re.fullmatch(r'Level (10|15|20|25) Talent ([+]?[\d.]+) (Strength|Agility|Intelligence|Attack Speed|Damage|All Attributes) replaced with ([+]?[\d.]+) (Strength|Agility|Intelligence|Attack Speed|Damage|All Attributes)\.?', text, re.I)
    if not match or not old or not new:
        return False
    tier, amount_a, stat_a, amount_b, stat_b = match.groups()
    prefixes = {'strength': 'strength', 'agility': 'agility', 'intelligence': 'intelligence',
                'attack speed': 'attack_speed', 'damage': 'attack_damage', 'all attributes': 'all_stats'}
    def fits(hero, amount, stat):
        return any(generic_talent(hero, talent) and talent['key'].startswith('special_bonus_' + prefixes[stat.lower()] + '_')
                   and talent['values']['value'] == [float(amount)]
                   and talent.get('unlockLevel', 10 + (i // 2) * 5) == int(tier)
                   for i, talent in enumerate(hero['talents']))
    return fits(old, amount_a, stat_a) and fits(new, amount_b, stat_b)


def patch_changes(document, previous, current):
    patch = document.get('patch_number')
    source = f'https://www.dota2.com/datafeed/patchnotes?version={patch}&language=english'
    changes = []
    heroes = {h['id']: h['key'] for s in [previous or {}, current] for h in s.get('heroes', [])}
    items = {i['id']: i['key'] for s in [previous or {}, current] for i in s.get('items', [])}
    old_heroes = {h['key']: h for h in (previous or {}).get('heroes', [])}
    new_heroes = {h['key']: h for h in current.get('heroes', [])}
    recognized = {'general_notes', 'heroes', 'items', 'neutral_items', 'neutral_creeps', 'creeps', 'buildings'}
    if not patch or document.get('success') is False or not any(k in document for k in recognized):
        return [issue('global', None, 'patch-schema', '', None, patch, 'Patch-note schema is missing or unrecognized.', source=source)]

    def walk(node, path, scope='global', key=None, outside=False):
        if isinstance(node, list):
            for i, child in enumerate(node):
                walk(child, f'{path}[{i}]', scope, key, outside)
        elif isinstance(node, dict):
            if 'hero_id' in node:
                scope, key = 'hero', heroes.get(node['hero_id'])
                outside = key is None
            elif path.startswith('items') and (node.get('is_general_note') or node.get('ability_id') == -1):
                scope, key, outside = 'global', None, False
            elif path.startswith('items') and 'ability_id' in node:
                scope, key = 'item', items.get(node['ability_id'])
                outside = key is None
            for field, value in node.items():
                if field in {'note', 'title', 'info'} and not isinstance(value, str):
                    changes.append(issue(scope, key, 'patch-schema', f'{path}.{field}', None, value,
                                         'Patch note has an unexpected value type.', source=source))
                    continue
                if field in {'note', 'title', 'info'} and isinstance(value, str):
                    text = html.unescape(re.sub(r'<[^>]+>', ' ', value)).strip()
                    if not text:
                        continue
                    numeric = bool(NUMERIC_NOTE.fullmatch(text)) and not MECHANIC_NOTE.search(re.sub(r'\bTalents?\b', '', text, flags=re.I))
                    known_talent = scope == 'hero' and supported_talent_replacement(text, old_heroes.get(key), new_heroes.get(key))
                    status = 'outside-scope' if outside else 'automatic' if scope != 'global' and (numeric or known_talent) else 'needs-review'
                    # Section titles organize notes; structural flags in titles still matter.
                    if field == 'title' and not MECHANIC_NOTE.search(text):
                        continue
                    changes.append(issue(scope, key, 'patch-note', f'{patch}:{path}.{field}', None, text,
                                         'Patch note needs mechanic review.' if status == 'needs-review' else 'Numeric source refresh.' if status == 'automatic' else 'Entity is outside this calculator snapshot.',
                                         status, patch=patch, source=source))
                elif isinstance(value, (dict, list)):
                    walk(value, f'{path}.{field}', scope, key, outside)
                elif outside and path.startswith('neutral_creeps[') and field in {'name', 'localized_name'} and isinstance(value, str):
                    continue  # Record identity metadata for creeps the calculator excludes.
                elif field not in {'hero_id', 'ability_id', 'indent_level', 'postfix_lines', 'style', 'facet',
                                    'facet_icon', 'facet_color', 'icon', 'aghanims', 'hide_dot', 'is_general_note'} and value:
                    changes.append(issue(scope, key, 'patch-schema', f'{path}.{field}', None, value,
                                         'Unrecognized patch-note text field.', source=source))
        elif node is not None:
            changes.append(issue(scope, key, 'patch-schema', path, None, node,
                                 'Patch-note collection contains an unexpected entry.', source=source))
    metadata = {'patch_number', 'patch_name', 'patch_timestamp', 'success'}
    for key, value in document.items():
        if key in metadata:
            continue
        if key not in recognized and isinstance(value, (list, dict)) and value:
            changes.append(issue('global', None, 'patch-schema', key, None, patch, f'Unrecognized patch-note section: {key}', source=source))
        walk(value, key, outside=key in {'neutral_items', 'neutral_creeps', 'creeps', 'buildings'})
    return changes


def audit(previous, current, documents=(), source_issues=()):
    changes = snapshot_changes(previous, current)
    for document in documents:
        changes.extend(patch_changes(document, previous, current))
        if re.fullmatch(r'\d+\.\d+', str(document.get('patch_number', ''))):
            changes.append(issue('global', None, 'major-patch', document['patch_number'], None,
                                 document['patch_number'], 'Major version: review shared combat and progression rules.'))
    changes.extend(source_issues)
    carried = {entry['id']: entry for entry in (previous or {}).get('maintenance', {}).get('issues', [])}
    # A no-op refresh must not erase unresolved review work.
    for entry in changes:
        if entry['status'] == 'needs-review':
            # Identical changes can recur after a rollback. A past approval covered only that occurrence.
            carried[entry['id']] = entry
    issues = sorted(carried.values(), key=lambda e: (e['scope'], e.get('key') or '', e['id']))
    groups = {}
    for entry in issues:
        if entry['status'] == 'needs-review':
            group = groups.setdefault((entry['scope'], entry.get('key')), {'scope': entry['scope'], 'key': entry.get('key'), 'issueIds': []})
            group['issueIds'].append(entry['id'])
    return {'schemaVersion': 1, 'fromPatch': (previous or {}).get('patch'), 'toPatch': current['patch'],
            'patchesChecked': [d.get('patch_number') for d in documents], 'changes': changes, 'issues': issues,
            'reviewGroups': list(groups.values()),
            'summary': {state: sum(e['status'] == state for e in changes) for state in ('automatic', 'needs-review', 'outside-scope')},
            'pending': sum(e['status'] == 'needs-review' for e in issues)}


def markdown(report):
    lines = [f"# Dota update: {report['fromPatch']} → {report['toPatch']}", '',
             f"Automatic changes: {report['summary']['automatic']}. Pending review: {report['pending']} findings across {len(report['reviewGroups'])} scopes.", '',
             'These flags do not update reviewed calculation fingerprints. Fix/validate mechanics before accepting specific IDs.', '']
    current_group = None
    for entry in report['issues']:
        group = (entry['scope'], entry.get('key'))
        if group != current_group:
            lines.extend(['', f"## {entry['scope']}: {entry.get('key') or 'shared rules'}", ''])
            current_group = group
        lines.extend([f"- [{entry['status']}] `{entry['id']}` — {entry['scope']} {entry.get('key') or ''}: {entry['reason']}",
                      f"  Path: `{entry['path']}`", f"  Before: {canonical(entry['before'])}", f"  After: {canonical(entry['after'])}"])
        if entry.get('source'):
            lines.append(f"  Source: {entry['source']}")
    return '\n'.join(lines) + '\n'


def acknowledge(snapshot, ids, reason):
    if not reason or not reason.strip():
        raise ValueError('A specific review reason is required')
    records = {x['id']: x for x in snapshot.get('maintenance', {}).get('issues', [])}
    if not ids or set(ids) - records.keys():
        raise ValueError('Specify existing issue IDs; bulk acceptance is not supported')
    for key in ids:
        records[key]['status'] = 'accepted'
        records[key]['reviewReason'] = reason.strip()
    return snapshot


def calculation_blockers(snapshot, hero_key):
    # Item changes can affect any next-purchase comparison, so preserve one coherent catalog.
    return [entry for entry in snapshot.get('maintenance', {}).get('issues', [])
            if entry['status'] == 'needs-review' and (entry['scope'] in {'global', 'item'}
            or entry['scope'] == 'hero' and entry.get('key') == hero_key)]


def retain_compatible_data(previous, current):
    """Keep referenced or explicitly retained archives without advancing an unresolved hero."""
    previous = previous or {}
    old = previous.get('compatibility', {})
    versions = dict(old.get('versions', {}))
    retained = [key for key in old.get('retainedVersions', []) if key in versions]
    references, patches = {}, {}
    old_heroes = {h['key']: h for h in previous.get('heroes', [])}
    new_heroes = {h['key']: h for h in current['heroes']}
    old_references = old.get('heroVersions', {})
    archive = {key: value for key, value in previous.items() if key != 'compatibility'}
    archive_id = digest(archive) if old_heroes else None
    for key in new_heroes.keys() | old_heroes.keys() | old_references.keys():
        blocked = key in old_references or key not in new_heroes or bool(calculation_blockers(current, key))
        if not blocked:
            patches[key] = current['patch']
            continue
        if key in old_references:
            reference = old_references[key]
        elif key in old_heroes and not calculation_blockers(previous, key):
            reference = archive_id
            versions[reference] = archive
        else:
            reference = None
        references[key] = reference
        patches[key] = versions.get(reference, {}).get('patch') if reference else None
    referenced = {reference for reference in references.values() if reference}
    return {'schemaVersion': 1, 'heroPatches': patches, 'heroVersions': references,
            'manualReviews': old.get('manualReviews', {}),
            'versions': {key: value for key, value in versions.items() if key in referenced or key in retained},
            **({'retainedVersions': retained} if retained else {})}


def promote_heroes(snapshot, keys, reason):
    """Explicit final step after adapter/coverage validation; acknowledgement alone cannot promote."""
    if not reason or not reason.strip():
        raise ValueError('A validation reason is required to promote a hero')
    known = {h['key'] for h in snapshot['heroes']}
    if not keys or set(keys) - known:
        raise ValueError('Specify existing hero keys; bulk promotion is not supported')
    for key in keys:
        if calculation_blockers(snapshot, key) or any(
            issue['status'] == 'deferred' and issue['scope'] == 'hero' and issue['key'] == key
            for issue in snapshot.get('maintenance', {}).get('issues', [])
        ):
            raise ValueError(f'{key}: acknowledge its pending hero/global/item findings after validation first')
    compatibility = snapshot.setdefault('compatibility', {'schemaVersion': 1, 'heroPatches': {}, 'heroVersions': {}, 'versions': {}})
    for key in keys:
        compatibility['heroVersions'].pop(key, None)
        compatibility['heroPatches'][key] = snapshot['patch']
        compatibility.setdefault('manualReviews', {})[key] = {'patch': snapshot['patch'], 'reason': reason.strip()}
    referenced = {reference for reference in compatibility['heroVersions'].values() if reference}
    retained = set(compatibility.get('retainedVersions', []))
    compatibility['versions'] = {
        key: value for key, value in compatibility['versions'].items() if key in referenced or key in retained
    }
    return snapshot
