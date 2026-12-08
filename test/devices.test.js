import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  buildDiscoveredDevices,
  deviceExternalId,
  findDisplay,
  pollDisplays,
  refreshDisplays,
  resetState,
  sendImageToDisplay,
} from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { DISPLAYS, mockBridge } from './helpers.js';

const config = normalizeConfig({ bridge_url: 'http://bridge.local:8080/' });

beforeEach(() => resetState());

test('displays are discovered with normalized ids and a valid battery feature', async (t) => {
  mockBridge(t, { displays: DISPLAYS });
  const gladys = createFakeGladys();
  assert.equal(await refreshDisplays(gladys, config), 2);
  const devices = buildDiscoveredDevices(gladys);
  assert.equal(devices.length, 2);
  assert.equal(devices[0].name, 'Kitchen');
  assert.equal(devices[1].name, 'OpenDisplay EE:02');
  // The fake refuses what Gladys would refuse (min/max, unit, poll...).
  await gladys.publishDiscoveredDevices(devices);
  // Same display, any MAC spelling: same external id.
  assert.equal(
    deviceExternalId(gladys, 'AABBCCDDEE01'),
    deviceExternalId(gladys, 'aa:bb:cc:dd:ee:01'),
  );
  assert.ok(findDisplay(gladys, devices[0].external_id));
});

test('refresh publishes the battery levels', async (t) => {
  mockBridge(t, { displays: DISPLAYS });
  const gladys = createFakeGladys();
  await refreshDisplays(gladys, config);
  assert.deepEqual(
    gladys.fake.states.map((s) => s.state),
    [80, 15],
  );
});

test('battery_low fires once per drop, and again after a recovery', async (t) => {
  const displays = [{ id: 'aa:bb:cc:dd:ee:01', name: 'Kitchen', battery_percent: 10 }];
  mockBridge(t, { displays });
  const gladys = createFakeGladys();
  await refreshDisplays(gladys, config);
  await refreshDisplays(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, 'battery_low');
  assert.equal(gladys.fake.sceneEvents[0].data.battery, 10);
  displays[0].battery_percent = 90;
  await refreshDisplays(gladys, config);
  displays[0].battery_percent = 5;
  await refreshDisplays(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 2);
});

test('a display that disappears from the bridge is forgotten', async (t) => {
  const displays = [...DISPLAYS];
  mockBridge(t, { displays });
  const gladys = createFakeGladys();
  await refreshDisplays(gladys, config);
  displays.pop();
  await refreshDisplays(gladys, config);
  assert.equal(buildDiscoveredDevices(gladys).length, 1);
});

test('the poller honors the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  mockBridge(t, { displays: DISPLAYS });
  const gladys = createFakeGladys();
  assert.equal(await pollDisplays(gladys, config), true);
  t.mock.timers.tick(60_000);
  assert.equal(await pollDisplays(gladys, config), false, 'one minute is too early for 300 s');
  t.mock.timers.tick(250_000);
  assert.equal(await pollDisplays(gladys, config), true);
});

test('a bridge error is thrown with its HTTP status', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
  await assert.rejects(refreshDisplays(createFakeGladys(), config), /HTTP 500/);
});

test('an unset or non-http bridge URL is refused', async () => {
  const gladys = createFakeGladys();
  await assert.rejects(refreshDisplays(gladys, normalizeConfig()), /not configured/);
  await assert.rejects(
    refreshDisplays(gladys, normalizeConfig({ bridge_url: 'file:///etc/passwd' })),
    /http or https/,
  );
});

test('sendImageToDisplay downloads the image and posts it to the bridge', async (t) => {
  const bytes = Buffer.from([1, 2, 3]);
  const posts = [];
  mockBridge(t, {
    displays: DISPLAYS,
    images: { 'http://nas.local/a.png': { bytes, type: 'image/png' } },
    onPost: (url, init) => posts.push({ url, init }),
  });
  const gladys = createFakeGladys();
  await refreshDisplays(gladys, config);
  const id = deviceExternalId(gladys, 'aa:bb:cc:dd:ee:01');
  await sendImageToDisplay(gladys, id, 'http://nas.local/a.png', config);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].url, 'http://bridge.local:8080/displays/AA%3ABB%3ACC%3ADD%3AEE%3A01/image');
  assert.equal(posts[0].init.headers['Content-Type'], 'image/png');
  assert.deepEqual(posts[0].init.body, bytes);
});

test('sendImageToDisplay refuses unknown displays and non-image content', async (t) => {
  mockBridge(t, {
    displays: DISPLAYS,
    images: {
      'http://nas.local/page.html': { bytes: Buffer.from('<html>'), type: 'text/html' },
      'http://nas.local/big.png': { bytes: Buffer.alloc(3 * 1024 * 1024), type: 'image/png' },
    },
  });
  const gladys = createFakeGladys();
  await refreshDisplays(gladys, config);
  const id = deviceExternalId(gladys, 'aa:bb:cc:dd:ee:01');
  await assert.rejects(
    sendImageToDisplay(gladys, 'ext:nope', 'http://nas.local/a.png', config),
    /Unknown display/,
  );
  await assert.rejects(
    sendImageToDisplay(gladys, id, 'http://nas.local/page.html', config),
    /Unsupported/,
  );
  await assert.rejects(
    sendImageToDisplay(gladys, id, 'http://nas.local/big.png', config),
    /must weigh/,
  );
});
