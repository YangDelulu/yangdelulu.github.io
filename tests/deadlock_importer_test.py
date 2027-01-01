"""Offline import checks; no networking, third-party packages or mutation."""
import copy
import importlib.util
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from deadlock_data import localization, number, parse_kv3

spec = importlib.util.spec_from_file_location('refresh_deadlock', ROOT / 'scripts/refresh-deadlock.py')
updater = importlib.util.module_from_spec(spec)
spec.loader.exec_module(updater)


class ImportTests(unittest.TestCase):
    def test_standard_shop_excludes_broker_offers_and_granted_items_before_localization(self):
        item = {'m_eAbilityType': 'EAbilityType_Item', 'm_iItemTier': 'EModTier_1',
                'm_eItemSlotType': 'EItemSlotType_WeaponMod'}
        self.assertTrue(updater.standard_shop_item(item))
        self.assertTrue(updater.standard_shop_item(dict(item, m_eChristmasBrokerTier='EModTier_0')))
        for tier in range(1, 5):
            self.assertFalse(updater.standard_shop_item(dict(item, m_eChristmasBrokerTier=f'EModTier_{tier}')))
        self.assertFalse(updater.standard_shop_item(dict(item, m_bNotPurchasable=True)))
        # Missing text for a regular item must still fail the import.
        with self.assertRaisesRegex(ValueError, 'Unrecognized shop item: upgrade_new'):
            updater.normalize({'heroes': '{}', 'generic_data': '{}', 'abilities':
                '{ upgrade_new = { m_eAbilityType = "EAbilityType_Item" m_iItemTier = "EModTier_1" '
                'm_eItemSlotType = "EItemSlotType_WeaponMod" } }'}, '0' * 40)

    def test_kv3_annotations_arrays_comments_and_escapes(self):
        raw = '''<!-- header --> { x = resource_name:"file://path" child = subclass:{ z = -1.2 }
            // Ignore "fake" = {}
            arr = [ 1, true, "", "quote\\\"", ] /* skip */ }'''
        self.assertEqual(parse_kv3(raw), {'x': 'file://path', 'child': {'z': -1.2}, 'arr': [1, True, '', 'quote"']})
        with self.assertRaises(ValueError):
            parse_kv3('{ x 1 }')
        with self.assertRaises(ValueError):
            parse_kv3('{} trailing')

    def test_source_localization_and_units(self):
        self.assertEqual(localization('"hero_haze:n" "Haze"\n// "fake" "no"\n"label" "line\\nnext"'),
                         {'hero_haze:n': 'Haze', 'label': 'line\nnext'})
        self.assertEqual(number('2.75m'), 2.75)
        self.assertEqual(number('-12%'), -12)
        self.assertIsNone(number('100 200'))

    def test_real_snapshot_integrity_and_recipe_validation(self):
        data = json.loads((ROOT / 'src/data/deadlock.json').read_text())
        updater.validate(data)
        invalid = copy.deepcopy(data)
        invalid['items'][0]['components'] = [invalid['items'][0]['key']]
        with self.assertRaises(ValueError):
            updater.validate(invalid)
        invalid = copy.deepcopy(data)
        invalid['heroes'][0]['levels'][1]['ap'] += 1
        with self.assertRaises(ValueError):
            updater.validate(invalid)

    def test_numeric_updates_are_automatic_and_formula_changes_require_review(self):
        data = json.loads((ROOT / 'src/data/deadlock.json').read_text())
        numeric = copy.deepcopy(data)
        numeric['heroes'][0]['growth']['MODIFIER_VALUE_TECH_POWER'] += 0.1
        numeric['heroes'][0]['bonuses']['spirit'][0]['bonus'] += 1
        numeric['heroes'][0]['abilities'][0]['properties']['AbilityCooldown']['value'] += 1
        self.assertEqual(updater.signature(data), updater.signature(numeric))
        changed = copy.deepcopy(data)
        changed['heroes'][0]['abilities'][0]['properties']['AbilityCooldown']['scale']['_class'] = 'new_formula'
        self.assertNotEqual(updater.signature(data), updater.signature(changed))
        changed = copy.deepcopy(data)
        changed['heroes'][0]['abilities'][0]['key'] = 'ability_replacement'
        self.assertNotEqual(updater.signature(data), updater.signature(changed))
        numeric = copy.deepcopy(data)
        egg = next(i for i in numeric['items'] if i['key'] == 'upgrade_goose_egg')
        egg['properties']['BonusGoldPerMinute']['value'] += 4
        self.assertEqual(updater.signature(data), updater.signature(numeric))
        del egg['properties']['StartingGold']
        self.assertNotEqual(updater.signature(data), updater.signature(numeric))
        changed = copy.deepcopy(data)
        changed['rules']['upgradeCosts'] = [1, 2, 4]
        self.assertNotEqual(updater.signature(data), updater.signature(changed))

    def test_missing_income_and_changed_units_or_passive_scaling_fail_closed(self):
        data = json.loads((ROOT / 'src/data/deadlock.json').read_text())
        original = updater.signature(copy.deepcopy(data))
        item = next(i for i in data['items'] if i['key'] == 'upgrade_trophy_collector')
        prop = item['properties']['StackingGoldPerMinute']
        prop['scale']['_class'] = 'new_scaling'
        self.assertNotEqual(original, updater.signature(data))
        del prop['scale']['_class']
        stat = next(p for i in data['items'] for p in i['stats'].values() if not p['scale'])
        stat['scale'] = {'_class': 'conditional'}
        self.assertNotEqual(original, updater.signature(data))
        stat['scale'] = {}
        data['heroes'][0]['abilities'][0]['properties']['AbilityCooldown']['unit'] = 'minutes'
        self.assertNotEqual(original, updater.signature(data))
        del item['properties']['StackingGoldPerMinute']
        with self.assertRaisesRegex(ValueError, 'income field'):
            updater.validate(data)

    def test_guard_keeps_snapshot_until_explicit_promotion_and_preserves_review_record(self):
        data = json.loads((ROOT / 'src/data/deadlock.json').read_text())
        candidate = copy.deepcopy(data)
        candidate['heroes'][0]['abilities'][0]['properties']['AbilityCooldown']['scale']['_class'] = 'changed_formula'
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            output = root / 'snapshot.json'
            original = json.dumps(data)
            output.write_text(original)
            cache = root / 'cache'
            cache.mkdir()
            for path in updater.FILES.values():
                (cache / path.rsplit('/', 1)[-1]).write_text('{}')
            args = ['refresh-deadlock', '--offline', str(cache), '--revision', data['source']['revision'],
                    '--output', str(output), '--report-directory', str(root / 'report')]
            with patch.object(sys, 'argv', args), patch.object(updater, 'normalize', return_value=candidate), patch('builtins.print'):
                self.assertEqual(updater.main(), 2)
            self.assertEqual(output.read_text(), original)
            self.assertTrue((root / 'report/candidate.json').exists())
            with patch.object(sys, 'argv', args + ['--accept-mechanics', 'Reviewed in game']), patch.object(updater, 'normalize', return_value=candidate), patch('builtins.print'):
                self.assertEqual(updater.main(), 0)
            promoted = json.loads(output.read_text())
            self.assertEqual(promoted['review'][-1]['reason'], 'Reviewed in game')
            with patch.object(sys, 'argv', args), patch.object(updater, 'normalize', return_value=copy.deepcopy(candidate)), patch('builtins.print'):
                self.assertEqual(updater.main(), 0)
            self.assertEqual(json.loads(output.read_text())['review'], promoted['review'])


if __name__ == '__main__':
    unittest.main()
