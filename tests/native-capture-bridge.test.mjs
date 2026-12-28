import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const hook = await readFile('src/hooks/useTikoraNativeGameWaveCapture.ts', 'utf8')
const app = await readFile('src/App.tsx', 'utf8')
const controls = await readFile('src/components/FloatingGameControls.tsx', 'utf8')
const bridge = await readFile('src/hooks/useTikoraNativeGameWaveCapture.ts', 'utf8')

test('embedded GameWave native capture messages are scoped to its exact HTTPS parent origin and window', () => {
  assert.match(hook, /resolveTikoraParentOrigin/)
  assert.match(hook, /url\.protocol !== "https:"/)
  assert.match(hook, /event\.origin !== parentOrigin/)
  assert.match(hook, /event\.source !== window\.parent/)
  assert.match(hook, /window\.parent\.postMessage\(payload, parentOrigin\)/)
})

test('native capture requests carry validated room and request UUIDs and time out safely', () => {
  assert.match(bridge, /UUID_PATTERN\.test\(roomId\)/)
  assert.match(bridge, /UUID_PATTERN\.test\(requestId\)/)
  assert.match(bridge, /35_000/)
  assert.match(bridge, /GAMEWAVE_NATIVE_CAPTURE_REQUEST_V1/)
  assert.match(bridge, /TIKORA_GAMEWAVE_NATIVE_CAPTURE_RESULT_V1/)
})

test('floating gameplay controls expose native capture only when the TIKORA parent bridge is available', () => {
  assert.match(app, /useTikoraNativeGameWaveCapture\(embedded\)/)
  assert.match(app, /nativeCaptureAvailable=\{nativeCapture\.available\}/)
  assert.match(controls, /Android game capture/)
  assert.match(controls, /Stop Android capture/)
  assert.match(app, /nativeCapture\.stop\(previousRoomId\)/)
})
