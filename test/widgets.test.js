import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices, refreshDisplays, resetState } from '../src/devices/index.js';
import { DISPLAYS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { DISPLAYS, mockBridge } from './helpers.js';

const widget = WIDGETS[DISPLAYS_WIDGET];
const config = normalizeConfig({ bridge_url: 'http://bridge.local:8080' });
const getContent = (gladys, cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

beforeEach(() => resetState());

test('the content is valid with displays, and without any', async (t) => {
  const gladys = createFakeGladys();
  assert.deepEqual(validateWidgetContent(await getContent(gladys, normalizeConfig())), []);
  mockBridge(t, { displays: DISPLAYS });
  await refreshDisplays(gladys, config);
  assert.deepEqual(validateWidgetContent(await getContent(gladys)), []);
});

test('the live tiles reference published battery features', async (t) => {
  mockBridge(t, { displays: DISPLAYS });
  const gladys = createFakeGladys();
  await refreshDisplays(gladys, config);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent(gladys)).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature));
  }
});

test('the refresh button re-reads the displays and answers a short toast', async (t) => {
  mockBridge(t, { displays: DISPLAYS });
  const gladys = createFakeGladys();
  const button = (await getContent(gladys)).components.find((c) => c.type === 'button');
  const message = await widget.action(gladys, { actionKey: button.action.key, params: {}, config });
  assert.ok(message.en.length <= 200);
  assert.equal(buildDiscoveredDevices(gladys).length, 2);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(createFakeGladys(), { actionKey: 'nope', params: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
