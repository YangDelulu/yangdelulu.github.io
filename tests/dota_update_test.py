"""Offline update audits: snapshot contracts and representative major-patch nesting."""
import copy
import importlib.util
import json
import pathlib
import tempfile
import unittest
from unittest.mock import patch

ROOT = pathlib.Path(__file__).parents[1]
spec = importlib.util.spec_from_file_location('refresh', ROOT / 'scripts/refresh-dota.py')
refresh = importlib.util.module_from_spec(spec)
spec.loader.exec_module(refresh)
audit = refresh.dota_update
ACTIVE = json.loads((ROOT / 'src/data/dota.json').read_text())
SNAPSHOT = ACTIVE if ACTIVE['patch'] == '7.41f' else next(
    baseline for baseline in ACTIVE['compatibility']['versions'].values() if baseline['patch'] == '7.41f'
)


def fixture():
    h = copy.deepcopy(next(h for h in SNAPSHOT['heroes'] if h['key'] == 'axe'))
    i = copy.deepcopy(next(i for i in SNAPSHOT['items'] if i['key'] == 'dagon'))
    return {'patch': '7.40', 'heroes': [h], 'items': [i]}


class UpdateTests(unittest.TestCase):
    def test_noop_and_numeric_updates_are_automatic(self):
        old, new = fixture(), fixture()
        self.assertEqual(audit.audit(old, new)['changes'], [])
        new['heroes'][0]['attributes'][0] += 2
        new['items'][0]['cost'] += 50
        ability = new['heroes'][0]['abilities'][0]
        field = next(k for k, v in ability['values'].items() if v and not audit.RISKY_VALUE.search(k))
        ability['values'][field][0] += 10
        report = audit.audit(old, new)
        self.assertEqual(report['pending'], 0)
        self.assertEqual(report['summary']['automatic'], 3)

    def test_skill_addition_removal_and_unknown_fields_require_review(self):
        old, new = fixture(), fixture()
        skill = new['heroes'][0]['abilities'].pop()
        skill['key'] = 'new_skill'
        new['heroes'][0]['abilities'].append(skill)
        new['heroes'][0]['abilities'][0]['values']['new_damage_rule'] = [1]
        report = audit.audit(old, new)
        self.assertGreaterEqual(report['pending'], 2)
        self.assertTrue(any(e['kind'] == 'abilities-layout' for e in report['issues']))

    def test_generic_talent_replacement_and_reorder_are_automatic(self):
        old, new = fixture(), fixture()
        talent = next(t for t in new['heroes'][0]['talents'] if t['key'] == 'special_bonus_strength_15')
        self.assertTrue(audit.generic_talent(new['heroes'][0], talent))
        talent['key'] = 'special_bonus_agility_20'
        talent['values']['value'] = [20]
        talent['rawValues']['value']['value'] = '20'
        new['heroes'][0]['talents'].reverse()
        self.assertEqual(audit.audit(old, new)['pending'], 0)

    def test_unrecognized_talent_replacement_requires_review(self):
        old, new = fixture(), fixture()
        new['heroes'][0]['talents'][0]['key'] = 'special_bonus_unique_new_attack_trigger'
        self.assertGreater(audit.audit(old, new)['pending'], 0)

    def test_simple_talent_replacement_note_requires_matching_structured_effects(self):
        old, new = fixture(), fixture()
        talent = next(t for t in new['heroes'][0]['talents'] if t['key'] == 'special_bonus_strength_15')
        talent['key'] = 'special_bonus_agility_20'
        talent['values']['value'] = [20]
        talent['rawValues']['value']['value'] = '20'
        doc = {'patch_number': '7.40a', 'heroes': [{'hero_id': 2, 'talent_notes': [
            {'note': 'Level 20 Talent +15 Strength replaced with +20 Agility'}]}]}
        self.assertEqual(audit.patch_changes(doc, old, new)[0]['status'], 'automatic')
        self.assertEqual(audit.patch_changes(doc, old, old)[0]['status'], 'needs-review')

    def test_initial_feed_ids_and_derived_legacy_tiers_are_metadata_only(self):
        old = copy.deepcopy(SNAPSHOT)
        new = copy.deepcopy(SNAPSHOT)
        for hero in new['heroes']:
            for index, talent in enumerate(hero['talents']):
                talent['unlockLevel'] = 10 + (index // 2) * 5
                talent['id'] = 1000 + index
        self.assertEqual(audit.audit(old, new)['pending'], 0)

    def test_same_key_damage_type_behavior_rank_and_operation_changes_are_not_numbers(self):
        for field, value in [('damageType', 42), ('behavior', 'NEW_BEHAVIOR'), ('maxLevel', 99), ('grantedByShard', True)]:
            old, new = fixture(), fixture()
            new['heroes'][0]['abilities'][0][field] = value
            self.assertGreater(audit.audit(old, new)['pending'], 0, field)
        old, new = fixture(), fixture()
        for s in [old, new]:
            s['heroes'][0]['abilities'][0]['bonuses'] = {'damage': [{'name': 'talent', 'operation': 0, 'value': 10}]}
        new['heroes'][0]['abilities'][0]['bonuses']['damage'][0]['operation'] = 1
        self.assertGreater(audit.audit(old, new)['pending'], 0)

    def test_raw_scaling_identifiers_and_upgrade_operators_are_preserved(self):
        self.assertNotEqual(audit.expression_shape({'levelkey': 'quaslevel'}), audit.expression_shape({'levelkey': 'wexlevel'}))
        self.assertNotEqual(audit.expression_shape('+10'), audit.expression_shape('10'))
        self.assertEqual(audit.expression_shape('+10 +20'), audit.expression_shape('+15 +30'))
        self.assertNotEqual(audit.expression_shape('+10 +20'), audit.expression_shape('+15'))

    def test_patch_history_includes_intervening_major_and_letter_versions(self):
        patches = [{'patch_number': v, 'patch_timestamp': n} for n, v in enumerate(['7.39', '7.39a', '7.40', '7.40a', '7.40b'])]
        self.assertEqual(audit.patch_sequence(patches, '7.39a', '7.40b'), ['7.40', '7.40a', '7.40b'])
        with self.assertRaises(ValueError):
            audit.patch_sequence(patches, '7.38', '7.40b')

    def test_failed_patch_fetch_and_wrong_version_produce_review_issues(self):
        old, new = fixture(), fixture()
        with patch.object(refresh, 'fetch', side_effect=OSError('offline')):
            documents, issues = refresh.fetch_patch_history(old, new, [], ['7.40'])
        self.assertEqual(documents, [])
        self.assertEqual(issues[0]['kind'], 'patch-fetch')
        with patch.object(refresh, 'fetch', return_value={'patch_number': '7.39'}):
            self.assertTrue(refresh.fetch_patch_history(old, new, [], ['7.40'])[1])

    def test_major_patch_and_global_rules_flag_unchanged_hero_data(self):
        # Official 7.40 general_notes[].generic records the separate talent-point rule.
        doc = {'patch_number': '7.40', 'general_notes': [{'generic': [{'note': 'Talents now use their own points rather than ordinary skill points.'}]}]}
        report = audit.audit(fixture(), fixture(), [doc])
        self.assertEqual(report['pending'], 2)
        self.assertTrue(all(e['scope'] == 'global' for e in report['issues']))

    def test_neutral_creep_name_metadata_does_not_block_hero_calculations(self):
        doc = {'patch_number': '7.42a', 'neutral_creeps': [
            {'name': 'npc_dota_neutral_radigull', 'localized_name': 'Radigull',
             'neutral_creep_notes': [{'note': 'Cast range decreased from 500 to 400'}]},
        ]}
        report = audit.audit(fixture(), fixture(), [doc])
        self.assertEqual(report['pending'], 0)
        self.assertEqual(report['summary']['outside-scope'], 1)

    def test_nested_facet_ability_and_talent_notes_are_not_lost(self):
        # Official 7.36 contains talent_notes and abilities inside hero subsections.
        doc = {'patch_number': '7.36', 'heroes': [{'hero_id': 2, 'subsections': [{
            'title': 'Example facet', 'style': 'hero_facet',
            'talent_notes': [{'note': 'Level 25 talent replaced with an attack counter bonus.'}],
            'abilities': [{'ability_id': 1, 'ability_notes': [{'note': 'Critical strikes no longer use random rolls.'}]}]}]}]}
        changes = audit.patch_changes(doc, fixture(), fixture())
        self.assertTrue(any('talent_notes' in e['path'] for e in changes))
        self.assertTrue(any('ability_notes' in e['path'] for e in changes))
        self.assertTrue(all(e['key'] == 'axe' and e['status'] == 'needs-review' for e in changes))

    def test_general_item_notes_are_global_and_unknown_items_outside_scope(self):
        doc = {'patch_number': '7.41', 'items': [
            {'ability_id': -1, 'is_general_note': True, 'ability_notes': [{'note': 'All item cooldown rules changed.'}]},
            {'ability_id': 999999, 'ability_notes': [{'note': 'New neutral effect.'}]}]}
        changes = audit.patch_changes(doc, fixture(), fixture())
        self.assertEqual(changes[0]['scope'], 'global')
        self.assertEqual(changes[0]['status'], 'needs-review')
        self.assertEqual(changes[1]['status'], 'outside-scope')

    def test_unknown_schema_and_malformed_notes_fail_closed(self):
        for doc in [{'patch_number': '7.41', 'new_section': []},
                    {'patch_number': '7.41', 'heroes': [], 'new_section': [{'text': 'changed'}]},
                    {'patch_number': '7.41', 'general_notes': [{'note': 42}]}]:
            self.assertTrue(any(e['status'] == 'needs-review' for e in audit.patch_changes(doc, fixture(), fixture())))

    def test_numeric_patch_note_imports_but_cooldown_mode_change_needs_review(self):
        doc = {'patch_number': '7.40a', 'heroes': [{'hero_id': 2, 'abilities': [{'ability_id': 1, 'ability_notes': [
            {'note': 'Damage increased from 100/200/300 to 120/240/360'},
            {'note': 'Now has 2 charges and restores one every 30 seconds.'}]}]}]}
        changes = audit.patch_changes(doc, fixture(), fixture())
        self.assertEqual([e['status'] for e in changes], ['automatic', 'needs-review'])

    def test_pending_findings_survive_noop_and_acceptance_is_explicit(self):
        old, new = fixture(), fixture()
        new['heroes'][0]['abilities'][0]['damageType'] = 99
        report = audit.audit(old, new)
        new['maintenance'] = {'issues': report['issues']}
        self.assertEqual(audit.audit(new, new)['pending'], report['pending'])
        with self.assertRaises(ValueError):
            audit.acknowledge(new, [report['issues'][0]['id']], '')
        with self.assertRaises(ValueError):
            audit.acknowledge(new, ['all'], 'reviewed')
        audit.acknowledge(new, [report['issues'][0]['id']], 'Validated damage type in adapter and regression test.')
        self.assertEqual(audit.audit(new, new)['pending'], 0)
        newer = copy.deepcopy(new)
        newer['heroes'][0]['abilities'][0]['damageType'] = 100
        self.assertGreater(audit.audit(new, newer)['pending'], 0)

    def test_recurring_change_is_not_approved_by_an_old_acknowledgement(self):
        old, new = fixture(), fixture()
        new['heroes'][0]['abilities'].pop()
        report = audit.audit(old, new)
        old['maintenance'] = {'issues': report['issues']}
        audit.acknowledge(old, [report['issues'][0]['id']], 'Previously accepted before rollback')
        self.assertGreater(audit.audit(old, new)['pending'], 0)

    def test_review_does_not_replace_data_without_explicit_staging(self):
        with tempfile.TemporaryDirectory() as folder, patch('builtins.print'):
            target = pathlib.Path(folder) / 'snapshot.json'
            target.write_text('previous')
            candidate = {'patch': '7.42a'}
            self.assertEqual(refresh.save_snapshot(target, candidate, {'pending': 1}), 2)
            self.assertEqual(refresh.save_snapshot(target, candidate, {'pending': 0}, audit_only=True), 0)
            self.assertEqual(target.read_text(), 'previous')
            self.assertEqual(refresh.save_snapshot(target, candidate, {'pending': 1}, stage_review=True), 2)
            self.assertEqual(json.loads(target.read_text()), candidate)

    def test_existing_pending_flags_do_not_mutate_reviewed_fingerprints(self):
        path = ROOT / 'src/features/dota/heroCoverage.json'
        before = path.read_bytes()
        old, new = fixture(), fixture()
        new['heroes'][0]['abilities'].clear()
        audit.audit(old, new)
        self.assertEqual(path.read_bytes(), before)



class LegacyDataTests(unittest.TestCase):
    def changed(self):
        old, new = fixture(), fixture()
        new['patch'] = '7.41'
        new['heroes'][0]['abilities'].pop()
        report = audit.audit(old, new)
        new['maintenance'] = {'issues': report['issues']}
        return old, new

    def test_unsupported_change_keeps_a_coherent_previous_dataset(self):
        old, new = self.changed()
        new['items'][0]['cost'] += 200
        compatibility = audit.retain_compatible_data(old, new)
        archive = compatibility['versions'][compatibility['heroVersions']['axe']]
        self.assertEqual(archive['heroes'], old['heroes'])
        self.assertEqual(archive['items'], old['items'])
        self.assertEqual(compatibility['heroPatches']['axe'], '7.40')
        self.assertNotIn('compatibility', archive)

    def test_successive_patches_and_acknowledgement_do_not_overwrite_legacy_data(self):
        old, new = self.changed()
        new['compatibility'] = audit.retain_compatible_data(old, new)
        newer = copy.deepcopy(new)
        newer['patch'] = '7.41a'
        newer['heroes'][0]['baseDamageMin'] += 100
        for finding in newer['maintenance']['issues']:
            finding['status'] = 'accepted'
        newer['compatibility'] = audit.retain_compatible_data(new, newer)
        self.assertEqual(newer['compatibility']['heroPatches']['axe'], '7.40')
        self.assertEqual(newer['compatibility']['heroVersions'], new['compatibility']['heroVersions'])
        audit.promote_heroes(newer, ['axe'], 'Updated adapter and verified source fingerprints and regression cases.')
        self.assertEqual(newer['compatibility']['heroPatches']['axe'], '7.41a')
        self.assertEqual(newer['compatibility']['versions'], {})
        self.assertEqual(newer['compatibility']['heroVersions'], {})

    def test_retained_archive_survives_promotion_and_refresh(self):
        old, new = fixture(), fixture()
        new['patch'] = '7.40a'
        new['maintenance'] = {'issues': [audit.issue('hero', 'axe', 'example', '', None, 'changed', 'Mechanics changed')]}
        new['compatibility'] = audit.retain_compatible_data(old, new)
        reference = new['compatibility']['heroVersions']['axe']
        new['compatibility']['retainedVersions'] = [reference]
        audit.acknowledge(new, [new['maintenance']['issues'][0]['id']], 'Verified.')
        audit.promote_heroes(new, ['axe'], 'Verified updated adapter.')
        self.assertEqual(new['compatibility']['heroVersions'], {})
        self.assertEqual(new['compatibility']['versions'][reference]['patch'], '7.40')
        later = {**fixture(), 'patch': '7.40b'}
        compatibility = audit.retain_compatible_data(new, later)
        self.assertEqual(compatibility['retainedVersions'], [reference])
        self.assertEqual(compatibility['versions'][reference]['patch'], '7.40')

    def test_new_hero_has_no_fabricated_legacy_snapshot(self):
        old, new = fixture(), fixture()
        h = copy.deepcopy(new['heroes'][0]); h['key'] = 'new_hero'; new['heroes'].append(h)
        new['maintenance'] = {'issues': audit.audit(old, new)['issues']}
        result = audit.retain_compatible_data(old, new)
        self.assertIsNone(result['heroVersions']['new_hero'])
        self.assertIsNone(result['heroPatches']['new_hero'])
        self.assertEqual(result['versions'], {})

    def test_global_and_item_flags_keep_old_items_for_every_hero(self):
        old, new = fixture(), fixture()
        for scope in ['global', 'item']:
            new['maintenance'] = {'issues': [audit.issue(scope, 'dagon' if scope == 'item' else None, 'test', '', None, 'changed', 'Mechanics changed')]}
            result = audit.retain_compatible_data(old, new)
            self.assertIn('axe', result['heroVersions'])
            with self.assertRaises(ValueError):
                audit.promote_heroes({**new, 'compatibility': result}, ['axe'], 'Not yet reviewed')

    def test_supported_refresh_advances_patch_without_growing_archives(self):
        old, new = fixture(), fixture()
        new['patch'] = '7.40a'
        new['heroes'][0]['baseDamageMin'] += 1
        result = audit.retain_compatible_data(old, new)
        self.assertEqual(result['heroPatches']['axe'], '7.40a')
        self.assertEqual(result['versions'], {})

if __name__ == '__main__':
    unittest.main()
