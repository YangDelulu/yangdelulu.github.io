"""Resolve public game mirror refs before importing revision-pinned files."""

import re
import subprocess


def github_revision(repository):
    ref = 'refs/heads/master'
    try:
        resolved = subprocess.check_output(
            ['git', 'ls-remote', '--exit-code', f'https://github.com/{repository}.git', ref],
            text=True, timeout=30,
        ).strip()
    except (subprocess.SubprocessError, OSError) as error:
        raise ValueError(f'Could not resolve the public game-data revision for {repository}') from error
    revision, _, returned_ref = resolved.partition('\t')
    if returned_ref != ref or not re.fullmatch(r'[a-f0-9]{40}', revision):
        raise ValueError(f'Unexpected game-data revision for {repository}')
    return revision
