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
STATUS = REVIEW / 'status.json'
ART = 'public/images/deadlock'
DOTA = DATA / 'dota.json'
DEADLOCK = DATA / 'deadlock.json'
DEADLOCK_ART = DATA / 'deadlock-art.json'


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
        data.pop('supplementCommit')
    else:
        # Preserve the original provenance if the extracted game values are identical.
        data.pop('source')
    return data


def refresh(snapshot, paths, importer, tests, artwork=False):
    previous = comparable_snapshot(snapshot)

    def hold(state, reason):
        restore(paths)
        return {'state': state, 'reason': reason}

    result = run(sys.executable, *importer, timeout=360)
    if result:
        if result == 2:
            return hold('review', 'Importer flagged changes')
        return hold('error', 'Source or importer failed')
    if comparable_snapshot(snapshot) == previous:
        restore(paths)
        return {'state': 'unchanged'}

    if artwork and run(sys.executable, 'scripts/refresh-deadlock-art.py', timeout=180):
        return hold('error', 'Artwork refresh failed')
    if run('npm', 'run', 'build', timeout=120):
        return hold('review', 'Candidate build failed')
    if not tests or run('npx', '--no-install', 'playwright', 'test', *tests, timeout=480):
        return hold('review', 'Candidate regression tests failed')
    return {'state': 'updated'}


def report_status(status):
    dota = json.loads(DOTA.read_text())
    status['dota']['patch'] = dota['patch']
    status['dota']['legacyHeroes'] = sorted(dota['compatibility']['heroVersions'])
    status['dota']['limitedItems'] = sorted(i['key'] for i in dota['maintenance']['issues']
                                            if i['status'] == 'limited' and i['scope'] == 'item')
    status['deadlock']['revision'] = json.loads(DEADLOCK.read_text())['source']['revision']
    lines = []
    for key, name in [('dota', 'Dota 2'), ('deadlock', 'Deadlock')]:
        entry = status[key]
        version = entry.get('patch') or entry['revision'][:12]
        detail = entry.get('reason', '')
        path = REVIEW / ('dota.json' if key == 'dota' else 'deadlock/refresh-report.json')
        if entry['state'] == 'review' and path.exists():
            report = json.loads(path.read_text())
            if key == 'dota':
                entry.update(candidatePatch=report['toPatch'], pending=report['pending'], scopes=report['reviewGroups'])
                if report['pending']:
                    detail += f" ({report['pending']} findings across {len(report['reviewGroups'])} scopes)"
            else:
                entry['candidateRevision'] = report['revision']
        lines.append(f"- **{name}** · {entry['state']} · snapshot {version}" + (f" · {detail}" if detail else ''))
        if entry['state'] in ('review', 'error'):
            print(f"::warning title={name} snapshot retained::{detail}. See game-data-review and the refresh log.")
    STATUS.write_text(json.dumps(status, indent=2) + '\n')
    lines.append(f"- Dota coverage · {len(status['dota']['legacyHeroes'])} archived heroes, "
                 f"{len(status['dota']['limitedItems'])} limited items. See game-data-review/status.json for keys.")
    summary = '\n'.join(lines)
    print(summary)
    if target := os.getenv('GITHUB_STEP_SUMMARY'):
        with Path(target).open('a') as output:
            output.write(f'## Game data refresh\n\n{summary}\n')


def main():
    os.chdir(ROOT)
    # The workflow uses a fresh checkout. Protect any existing edits if invoked locally.
    paths = [DOTA, DEADLOCK, DEADLOCK_ART, ART]
    if subprocess.check_output(['git', 'status', '--porcelain', '--', *paths]).strip():
        raise SystemExit('Start from a clean checkout of the released game data and artwork.')

    REVIEW.mkdir(parents=True, exist_ok=True)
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
    report_status(status)


if __name__ == '__main__':
    main()
