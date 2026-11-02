"""Offline regression checks for Valve game-definition parsing."""
import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location('dota_importer', pathlib.Path(__file__).parents[1] / 'scripts/refresh-dota.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ImporterTests(unittest.TestCase):
    def test_empty_values_and_quoted_inline_comments_do_not_shift_fields(self):
        result = module.vdf('''"DOTAHeroes" {
          "hero" { "Ability1" "" // comment containing "quoted words"
            "BaseAttackSpeed" "110" "AttackRate" "1.4"
            "Nested" { "value" "2" }
          }
        }''')
        self.assertEqual(result['DOTAHeroes']['hero'], {
            'Ability1': '', 'BaseAttackSpeed': '110', 'AttackRate': '1.4', 'Nested': {'value': '2'}})

    def test_comment_marker_inside_quoted_value_is_preserved(self):
        self.assertEqual(module.vdf('"url" "https://www.dota2.com/"'), {'url': 'https://www.dota2.com/'})

    def test_nonfinite_numbers_are_rejected(self):
        for value in ['NaN', 'inf', '-inf']:
            with self.assertRaises(ValueError):
                module.numeric(value)

    def test_truncated_or_unbalanced_blocks_are_rejected(self):
        for source in ['"root" { "key" "value"', '}']:
            with self.assertRaises(ValueError):
                module.vdf(source)

    def test_ability_preserves_rank_metadata_and_raw_upgrade_operations(self):
        source = {'name': 'test_skill', 'name_loc': 'Test skill', 'desc_loc': 'A buff',
                  'max_level': 1, 'type': 0, 'ability_is_innate': True,
                  'ability_is_granted_by_shard': True, 'damage': 2,
                  'cooldowns': [8], 'special_values': [
                      {'name': 'speed', 'values_float': [10], 'values_scepter': [1],
                       'values_shard': [2], 'bonuses': [{'name': 'talent', 'value': 2, 'operation': 1}]}]}
        raw = {'RequiredLevel': '3', 'LevelsBetweenUpgrades': '4',
               'LinkedAbility': 'other_skill', 'DependentOnAbility': 'ultimate',
               'AbilityValues': {'speed': {'value': '10', 'hero_levelup': '+1',
                                         'special_bonus_scepter': '-1', 'levelkey': 'wexlevel'}}}
        result = module.ability(source, raw)
        self.assertEqual((result['maxLevel'], result['requiredLevel'], result['levelsBetweenUpgrades']), (1, 3, 4))
        self.assertTrue(result['innate'])
        self.assertTrue(result['grantedByShard'])
        self.assertEqual(result['linkedAbility'], 'other_skill')
        self.assertEqual(result['dependentOnAbility'], 'ultimate')
        self.assertEqual(result['scepterValues']['speed'], [1])
        self.assertEqual(result['rawValues']['speed']['special_bonus_scepter'], '-1')
        self.assertEqual(result['rawValues']['speed']['hero_levelup'], '+1')
        self.assertEqual(result['rawValues']['speed']['levelkey'], 'wexlevel')
        self.assertEqual(result['bonuses']['speed'][0]['operation'], 1)

    def test_explicit_inheritance_merges_specials_without_importing_other_abilities(self):
        definitions = {'parent': {'AbilityBehavior': 'PASSIVE', 'MaxLevel': '4',
                                  'AbilityValues': {'damage': '10', 'speed': '20'}},
                       'child': {'_base': 'parent', 'MaxLevel': '1', 'AbilityValues': {'damage': '30'}},
                       'unrelated_deprecated': {'MaxLevel': '9'}}
        result = module.ability_definition('child', definitions)
        self.assertEqual(result['MaxLevel'], '1')
        self.assertEqual(result['AbilityBehavior'], 'PASSIVE')
        self.assertEqual(result['AbilityValues'], {'damage': '30', 'speed': '20'})
        self.assertEqual(module.ability_definition('missing', definitions), {'AbilityValues': {}})
        self.assertEqual(definitions['parent']['AbilityValues']['damage'], '10')

    def test_inherited_special_metadata_keeps_base_value_when_child_only_adds_a_bonus(self):
        definitions = {'parent': {'AbilityValues': {'speed': {'value': '10', 'hero_levelup': '+2'}}},
                       'child': {'_base': 'parent', 'AbilityValues': {'speed': {'special_bonus_shard': '+5'}}}}
        self.assertEqual(module.ability_definition('child', definitions)['AbilityValues']['speed'],
                         {'value': '10', 'hero_levelup': '+2', 'special_bonus_shard': '+5'})

    def test_inheritance_cycles_fail_instead_of_hanging(self):
        with self.assertRaises(ValueError):
            module.ability_definition('a', {'a': {'_base': 'b'}, 'b': {'_base': 'a'}})

    def test_ultimate_default_unlocks_and_rank_count_are_not_value_array_length(self):
        result = module.ability({'name': 'ultimate', 'name_loc': 'Ultimate', 'desc_loc': '',
                                 'type': 1, 'max_level': 3, 'special_values': [
                                     {'name': 'speed', 'values_float': [100]}]})
        self.assertEqual((result['requiredLevel'], result['levelsBetweenUpgrades']), (6, 6))
        self.assertEqual(result['maxLevel'], 3)
        self.assertEqual(result['shardValues'], {})

    def test_meepo_dynamic_skill_metadata_supersedes_stale_outer_metadata(self):
        result = module.ability({'name': 'meepo_divided_we_stand', 'name_loc': 'Divided We Stand',
                                 'desc_loc': '', 'type': 1, 'max_level': 3, 'special_values': [
                                     {'name': 'max_level', 'values_float': [4]},
                                     {'name': 'required_level', 'values_float': [3]},
                                     {'name': 'levels_between_upgrades', 'values_float': [7]}]},
                                {'RequiredLevel': '4', 'LevelsBetweenUpgrades': '7'})
        self.assertEqual((result['maxLevel'], result['requiredLevel'], result['levelsBetweenUpgrades']), (4, 3, 7))

    def test_only_live_hero_abilities_are_imported_and_attributes_use_current_definition(self):
        hero = {'id': 1, 'name': 'npc_dota_hero_test', 'name_loc': 'Test', 'primary_attr': 0,
                'attack_capability': 1, 'str_base': 20, 'agi_base': 10, 'int_base': 15,
                'str_gain': 2, 'agi_gain': 1, 'int_gain': 1.5, 'damage_min': 30, 'damage_max': 40,
                'attack_rate': 1.7, 'attack_range': 150, 'abilities': [
                    {'name': 'test_live', 'name_loc': 'Live', 'desc_loc': '', 'special_values': []}],
                'talents': []}
        extra = {'AttackAnimationPoint': '0.65', 'ProjectileSpeed': '1000',
                 'AbilityDefinitions': {'test_live': {'Innate': '1'},
                                        'invoker_attribute_bonus': {'AbilityValues': {'attribute_bonus_per_level': '6'}}}}
        base = {'AttackDamageMin': '10', 'AttackDamageMax': '20', 'BaseAttackSpeed': '100'}
        common = {'attribute_bonus': {'AbilityValues': {'attribute_bonus_all': '4'}},
                  'special_bonus_attributes': {'MaxLevel': '7', 'RequiredLevel': '2',
                                               'AbilityValues': {'value': '2 4 6 8 10 12 14'}}}
        result = module.hero_record(hero, extra, base, common)
        self.assertEqual((result['attackPoint'], result['projectileSpeed']), (0.65, 1000))
        self.assertEqual([a['key'] for a in result['abilities']], ['test_live'])
        self.assertEqual(result['attributeSkill'], {'key': 'special_bonus_attributes', 'maxLevel': 7,
                                                   'requiredLevel': 2, 'rawValues': {'value': '2 4 6 8 10 12 14'}})


if __name__ == '__main__':
    unittest.main()
