#!/usr/bin/env python3
"""Prepare independent, validated game updates in a clean release checkout."""

import glob
import json
import os
from pathlib import Path
import signal
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
REVIEW = Path('.tools/game-data-review')
DATA = Path('src/data')
STATUS = DATA / 'game-update-status.json'
ART = 'public/images/deadlock'
DOTA = DATA / 'dota.json'
DEADLOCK = DATA / 'deadlock.json'
DEADLOCK_ART = DATA / 'deadlock-art.json'

REVIEW_REQUIRED = 'Newer game data is awaiting review.'
UNAVAILABLE = 'The latest data check was unavailable.'


def run(*args, timeout=None):
    print('+', *args, flush=True)
    # A timed-out Playwright process can leave its preview server running.
    with subprocess.Popen(args, start_new_session=True) as process:
        try:
            return process.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            print(f'Timed out after {timeout} seconds.', file=sys.stderr)
            return 1


def restore(paths):
    subprocess.run(['git', 'restore', '--', *paths], check=True)
    if ART in paths:
        # Artwork refresh may create files before a later download fails.
        subprocess.run(['git', 'clean', '-fd', '--', ART], check=True)


def comparable_snapshot(path):
    data = json.loads(path.read_text())
    if path == DOTA:
        data.pop('fetchedAt')
    else:
        # Preserve the original provenance if the extracted game values are identical.
        data.pop('source')
    return data


def refresh(snapshot, paths, importer, tests, artwork=False):
    previous = comparable_snapshot(snapshot)
    result = run(sys.executable, *importer, timeout=360)
    if result:
        restore(paths)
        return REVIEW_REQUIRED if result == 2 else UNAVAILABLE
    if comparable_snapshot(snapshot) == previous:
        restore(paths)
        return ''

    if artwork and run(sys.executable, 'scripts/refresh-deadlock-art.py', timeout=180):
        restore(paths)
        return UNAVAILABLE
    if run('npm', 'run', 'build', timeout=120) or run(
        'npx', '--no-install', 'playwright', 'test', *tests, timeout=240
    ):
        restore(paths)
        return REVIEW_REQUIRED
    return ''


def main():
    os.chdir(ROOT)
    # The workflow uses a fresh checkout. Protect any existing edits if invoked locally.
    paths = [DOTA, DEADLOCK, DEADLOCK_ART, STATUS, ART]
    if subprocess.check_output(['git', 'status', '--porcelain', '--', *paths]).strip():
        raise SystemExit('Start from a clean checkout of the released game data and artwork.')

    status = {
        'dota': refresh(
            DOTA, [DOTA],
            ['scripts/refresh-dota.py', '--report', str(REVIEW / 'dota.json')],
            sorted(glob.glob('tests/dota*.spec.mjs')),
        ),
        'deadlock': refresh(
            DEADLOCK, [DEADLOCK, DEADLOCK_ART, ART],
            ['scripts/refresh-deadlock.py', '--report-directory', str(REVIEW / 'deadlock')],
            ['tests/deadlock.spec.mjs'], artwork=True,
        ),
    }
    STATUS.write_text(json.dumps(status) + '\n')
    summary = '\n'.join(
        f'- {name}: {status[key] or "Validated or already current."}'
        for key, name in [('dota', 'Dota 2'), ('deadlock', 'Deadlock')]
    )
    print(summary)
    if target := os.getenv('GITHUB_STEP_SUMMARY'):
        with Path(target).open('a') as output:
            output.write(f'## Game data refresh\n\n{summary}\n')


if __name__ == '__main__':
    main()
