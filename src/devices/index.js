// -----------------------------------------------------------------------------
// OpenDisplay devices: one Gladys device per e-paper display the bridge sees.
//
// The displays live in `known` (refreshed from the bridge): discovery, polling,
// the scene actions and the widget all read it. A device external_id is built
// from the display's MAC address, never from its name.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
  createLogger,
} from '@gladysassistant/integration-sdk';
import { fetchImage, listDisplays, normalizeId, sendImage } from '../opendisplay.js';

const logger = createLogger({ name: 'displays' });

export const DEVICE_TYPE = 'display';
export const BATTERY_FEATURE = 'battery';
export const BATTERY_LOW_TRIGGER = 'battery_low';

// Every scene trigger key the code fires: each must be declared in the
// manifest `scene_triggers` (the tests check it, both ways).
export const SCENE_TRIGGER_KEYS = [BATTERY_LOW_TRIGGER];

// Gladys' poll ticks drift by a few ms: a read due within the next half-minute
// runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/** @type {Map<string, ReturnType<import('../opendisplay.js').parseDisplay>>} */
const known = new Map();
// Displays currently under the threshold, so the trigger fires once per drop.
const lowBattery = new Set();
let lastRefresh;

/** Forget everything (tests). */
export function resetState() {
  known.clear();
  lowBattery.clear();
  lastRefresh = undefined;
}

export function knownDisplays() {
  return [...known.values()];
}

export function deviceExternalId(gladys, displayId) {
  return gladys.externalIds(DEVICE_TYPE, normalizeId(displayId)).device;
}

export function batteryFeatureId(gladys, displayId) {
  return gladys.externalIds(DEVICE_TYPE, normalizeId(displayId)).feature(BATTERY_FEATURE);
}

/** Find the known display behind a Gladys device external_id. */
export function findDisplay(gladys, externalId) {
  return knownDisplays().find((display) => deviceExternalId(gladys, display.id) === externalId);
}

/** The discovery payload for Gladys: one device per known display. */
export function buildDiscoveredDevices(gladys) {
  return knownDisplays().map((display) => {
    const ids = gladys.externalIds(DEVICE_TYPE, display.id);
    return {
      name: display.name,
      external_id: ids.device,
      // Gladys polls once a minute; the user's interval is applied in onPoll.
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Battery',
          external_id: ids.feature(BATTERY_FEATURE),
          category: DEVICE_FEATURE_CATEGORIES.BATTERY,
          type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  });
}

/**
 * Read the displays from the bridge, publish their battery levels and fire
 * `battery_low` when a display drops under the threshold.
 */
export async function refreshDisplays(gladys, config) {
  const displays = await listDisplays(config);
  const seen = new Set();
  const states = [];
  for (const display of displays) {
    seen.add(display.id);
    known.set(display.id, display);
    if (display.battery === null) {
      continue;
    }
    states.push({
      device_feature_external_id: batteryFeatureId(gladys, display.id),
      state: display.battery,
    });
    if (display.battery < config.low_battery_threshold) {
      if (!lowBattery.has(display.id)) {
        lowBattery.add(display.id);
        await gladys.publishSceneEvent(BATTERY_LOW_TRIGGER, {
          device: deviceExternalId(gladys, display.id),
          name: display.name,
          battery: display.battery,
        });
      }
    } else {
      lowBattery.delete(display.id);
    }
  }
  for (const id of [...known.keys()]) {
    if (!seen.has(id)) {
      known.delete(id);
      lowBattery.delete(id);
    }
  }
  if (states.length > 0) {
    await gladys.publishStates(states);
  }
  lastRefresh = Date.now();
  return displays.length;
}

/**
 * `onPoll` handler: refresh at the interval the user chose, skipping the
 * minute-paced polls in between. Resolves whether a read happened.
 */
export async function pollDisplays(gladys, config) {
  if (
    lastRefresh !== undefined &&
    Date.now() - lastRefresh < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
  ) {
    return false;
  }
  await refreshDisplays(gladys, config);
  return true;
}

/**
 * Send the image behind `imageUrl` to the display of `externalId`.
 * Resolves the display; throws when the display is unknown or a step fails.
 */
export async function sendImageToDisplay(gladys, externalId, imageUrl, config) {
  const display = findDisplay(gladys, externalId);
  if (!display) {
    throw new Error(`Unknown display ${externalId}`);
  }
  logger.info(`Sending an image to ${display.id}`);
  await sendImage(config, display.id, await fetchImage(imageUrl));
  return display;
}
