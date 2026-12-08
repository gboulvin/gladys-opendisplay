import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { deviceExternalId, refreshDisplays, resetState } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { DISPLAYS, mockBridge } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ bridge_url: 'http://bridge.local:8080' });
const IMAGE = 'http://nas.local/a.png';
const images = { [IMAGE]: { bytes: Buffer.from([1]), type: 'image/png' } };

const declaredOutputs = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

beforeEach(() => resetState());

test('send_image sends the image and returns the declared outputs', async (t) => {
  mockBridge(t, { displays: DISPLAYS, images });
  const gladys = createFakeGladys();
  await refreshDisplays(gladys, config);
  const eventsBefore = gladys.fake.sceneEvents.length;
  const outputs = await SCENE_ACTIONS.send_image(gladys, {
    fields: { device: deviceExternalId(gladys, 'aa:bb:cc:dd:ee:01'), image_url: IMAGE },
    config,
  });
  assert.deepEqual(outputs, { sent: true, error: '' });
  assert.deepEqual(Object.keys(outputs).sort(), declaredOutputs('send_image').sort());
  assert.equal(gladys.fake.sceneEvents.length, eventsBefore, 'an action never fires a trigger');
});

test('send_image reports a failure through its outputs instead of throwing', async (t) => {
  mockBridge(t, { displays: DISPLAYS, images });
  const gladys = createFakeGladys();
  await refreshDisplays(gladys, config);
  const outputs = await SCENE_ACTIONS.send_image(gladys, {
    fields: { device: 'ext:unknown', image_url: IMAGE },
    config,
  });
  assert.equal(outputs.sent, false);
  assert.match(outputs.error, /Unknown display/);
});

test('refresh_displays returns the number of displays', async (t) => {
  mockBridge(t, { displays: DISPLAYS });
  const outputs = await SCENE_ACTIONS.refresh_displays(createFakeGladys(), { config });
  assert.deepEqual(outputs, { displays: 2, error: '' });
  assert.deepEqual(Object.keys(outputs).sort(), declaredOutputs('refresh_displays').sort());
});

test('refresh_displays reports an unreachable bridge', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('connect ECONNREFUSED');
  });
  const outputs = await SCENE_ACTIONS.refresh_displays(createFakeGladys(), { config });
  assert.equal(outputs.displays, 0);
  assert.match(outputs.error, /ECONNREFUSED/);
});

test('battery_low data only carries declared keys', async (t) => {
  mockBridge(t, { displays: DISPLAYS });
  const gladys = createFakeGladys();
  await refreshDisplays(gladys, config);
  const [{ data }] = gladys.fake.sceneEvents;
  const trigger = manifest.scene_triggers.find((x) => x.key === 'battery_low');
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const [key, value] of Object.entries(data)) {
    assert.ok(declared.includes(key), `data.${key} is not declared, the core would drop it`);
    assert.ok(value === null || typeof value !== 'object');
  }
  assert.equal(data.device, deviceExternalId(gladys, 'AABBCCDDEE02'));
});
