export type NativeRelease = {
  version: string;
  versionCode: number;
  notes: string;
  publishedAt: string;
  tag: string;
  apkName: string;
  sha256: string;
};

export function repositoryUrl(repo: string): string | undefined {
  if (!/^[a-z\d-]+\/[a-z\d_.-]+$/i.test(repo)) return;
  const [, name] = repo.split('/');
  if (name === '.' || name === '..') return;
  return 'https://github.com/' + repo;
}

export function parseRelease(input: unknown): NativeRelease {
  if (!input || typeof input !== 'object')
    throw Error('Invalid release document.');
  const r = input as Record<string, unknown>;
  if (
    typeof r.version !== 'string' ||
    !/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(r.version) ||
    !Number.isSafeInteger(r.versionCode) ||
    Number(r.versionCode) < 1 ||
    typeof r.publishedAt !== 'string' ||
    !Number.isFinite(Date.parse(r.publishedAt)) ||
    typeof r.tag !== 'string' ||
    !/^[a-z\d][a-z\d_.-]{0,126}$/i.test(r.tag) ||
    r.apkName !== 'GYMFLOW-3D.apk' ||
    typeof r.sha256 !== 'string' ||
    !/^[a-f\d]{64}$/i.test(r.sha256) ||
    typeof r.notes !== 'string' ||
    r.notes.length > 32768
  )
    throw Error('Release metadata is incomplete or invalid.');
  return r as NativeRelease;
}

export function releaseLinks(repository: string, release?: NativeRelease) {
  const base = repositoryUrl(repository);
  if (!base) return;
  const latest = base + '/releases/latest';
  return {
    metadata: latest + '/download/gymflow-release.json',
    notes: release
      ? base + '/releases/tag/' + encodeURIComponent(release.tag)
      : latest,
    apk: release
      ? base +
        '/releases/download/' +
        encodeURIComponent(release.tag) +
        '/GYMFLOW-3D.apk'
      : undefined,
  };
}

export function restartBlock(activeWorkout: boolean, syncInProgress: boolean) {
  if (activeWorkout)
    return 'Finish or end the current workout before restarting.';
  if (syncInProgress)
    return 'Wait for the current backup to finish, then try again.';
}

export function parsePrivateRelease(input: unknown, repository: string) {
  if (!input || typeof input !== 'object') throw Error('Invalid private release response.');
  const value = input as Record<string, unknown>;
  if (typeof value.repo !== 'string' || value.repo.toLowerCase() !== repository.toLowerCase() || typeof value.apkUrl !== 'string') {
    throw Error('Private release repository mismatch.');
  }
  const release = parseRelease(value.release);
  const url = new URL(value.apkUrl);
  if (url.protocol !== 'https:' || url.hostname !== 'release-assets.githubusercontent.com' ||
      url.username || url.password || url.port || url.hash || url.pathname === '/') {
    throw Error('The private release download address is invalid.');
  }
  return {release, apkUrl: url.href};
}
