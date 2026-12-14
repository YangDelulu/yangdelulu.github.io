"""Exercise per-game release decisions with temporary snapshots and a local Git index."""
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('release', Path(__file__).parents[1] / 'scripts/refresh-site-games.py')
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        previous = Path.cwd()
        os.chdir(temporary.name)
        self.addCleanup(os.chdir, previous)
        release.DATA.mkdir(parents=True)
        release.REVIEW.mkdir(parents=True)
        Path(release.ART).mkdir(parents=True)
        (Path(release.ART) / 'old.png').write_bytes(b'original')
        release.DOTA.write_text(json.dumps(dict(patch='7.42a', fetchedAt='old', supplementCommit='old',
                                               compatibility={'heroVersions': {}}, maintenance={'issues': []})))
        release.DEADLOCK.write_text(json.dumps({'source': {'revision': 'original'}, 'cost': 800}))
        release.DEADLOCK_ART.write_text('{}')
        subprocess.run(['git', 'init', '-q'], check=True)
        subprocess.run(['git', 'add', '--', release.DOTA, release.DEADLOCK, release.DEADLOCK_ART, release.ART], check=True)

    def test_same_patch_review_holds_dota_while_deadlock_updates(self):
        original = release.DOTA.read_bytes()
        report = {'toPatch': '7.42a', 'pending': 1, 'reviewGroups': [{'scope': 'hero', 'key': 'bex'}]}
        (release.REVIEW / 'dota.json').write_text(json.dumps(report))
        with patch.object(release, 'run', return_value=2):
            dota = release.refresh(release.DOTA, [release.DOTA], ['import'], ['test'])
        self.assertEqual(release.DOTA.read_bytes(), original)
        def import_data(*args, **kwargs):
            if 'import' in args:
                release.DEADLOCK.write_text(json.dumps({'source': {'revision': 'next'}, 'cost': 900}))
            return 0
        with patch.object(release, 'run', side_effect=import_data) as run:
            deadlock = release.refresh(release.DEADLOCK, [release.DEADLOCK], ['import'], ['test'], artwork=True)
            self.assertEqual(run.call_count, 4)
        with patch.dict(os.environ, GITHUB_STEP_SUMMARY='summary.md'), patch('builtins.print') as log:
            release.report_status({'dota': dota, 'deadlock': deadlock})
        self.assertIn('::warning', str(log.call_args_list))
        self.assertIn('Dota 2** · review', Path('summary.md').read_text())
        status = json.loads(release.STATUS.read_text())
        self.assertEqual(status['dota']['scopes'], report['reviewGroups'])
        self.assertEqual(status['deadlock'], {'state': 'updated', 'revision': 'next'})
        self.assertFalse((release.DATA / 'game-update-status.json').exists())

    def test_rejected_candidate_restores_snapshot_manifest_and_artwork(self):
        previous = release.DEADLOCK.read_bytes()
        asset = Path(release.ART) / 'new.png'
        for results in [[1], [0, 1], [0, 0, 1], [0, 0, 0, 1]]:
            def candidate(*args, **kwargs):
                release.DEADLOCK.write_text('{"source": {}, "cost": 1}')
                release.DEADLOCK_ART.write_text('{"new":true}')
                asset.write_bytes(b'art')
                return results.pop(0)
            with patch.object(release, 'run', side_effect=candidate):
                result = release.refresh(release.DEADLOCK, [release.DEADLOCK, release.DEADLOCK_ART, release.ART],
                                         ['import'], ['test'], artwork=True)
            self.assertIn(result['state'], ('error', 'review'))
            self.assertEqual(release.DEADLOCK.read_bytes(), previous)
            self.assertEqual(release.DEADLOCK_ART.read_text(), '{}')
            self.assertFalse(asset.exists())

    def test_metadata_only_change_preserves_provenance_without_building(self):
        original = release.DOTA.read_bytes()
        def import_data(*args, **kwargs):
            updated = dict(json.loads(original), fetchedAt='new', supplementCommit='new')
            release.DOTA.write_text(json.dumps(updated))
            return 0
        with patch.object(release, 'run', side_effect=import_data) as run:
            result = release.refresh(release.DOTA, [release.DOTA], ['import'], ['test'])
        self.assertEqual(result['state'], 'unchanged')
        self.assertEqual(run.call_count, 1)
        self.assertEqual(release.DOTA.read_bytes(), original)
