export function compatibleRuntime(baseline, candidate) {
  const certificate='61f265af6eefbafc524936acb53a4c5791ee717c0bd949b4d76d576b5a7b4a32';
  return Boolean(baseline && /^[a-f0-9]{40,64}$/i.test(candidate.runtimeVersion) &&
    candidate.projectId && baseline.projectId===candidate.projectId &&
    baseline.applicationId==='app.gymflow.training' && baseline.platform==='android' &&
    baseline.runtimeVersion===candidate.runtimeVersion && baseline.channel===candidate.channel &&
    baseline.certificateSha256?.toLowerCase().replaceAll(':','')===certificate);
}
