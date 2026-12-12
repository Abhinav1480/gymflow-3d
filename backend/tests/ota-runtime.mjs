import assert from 'node:assert/strict';
import test from 'node:test';
import {compatibleRuntime} from '../../tools/ci/verified-runtime.mjs';
test('OTA only targets the installed project, signed app, runtime and channel',()=>{
  const candidate={projectId:'fixture',runtimeVersion:'a'.repeat(40),channel:'preview'};
  const binary={...candidate,platform:'android',applicationId:'app.gymflow.training',certificateSha256:'61f265af6eefbafc524936acb53a4c5791ee717c0bd949b4d76d576b5a7b4a32'};
  assert.ok(compatibleRuntime(binary,candidate));
  for(const field of Object.keys(binary))assert.equal(compatibleRuntime({...binary,[field]:'invalid'},candidate),false,field);
  assert.equal(compatibleRuntime(null,candidate),false);
});
