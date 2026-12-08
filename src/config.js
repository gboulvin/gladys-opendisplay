// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest ones.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // Base URL of the local OpenDisplay bridge (see docs): empty until set.
  bridge_url: '',
  // Seconds between two reads of the displays. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls.
  poll_frequency: 300,
  // Battery percentage under which the `battery_low` scene trigger fires.
  low_battery_threshold: 20,
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const number = (key) => {
    const value = Number(raw[key] ?? DEFAULT_CONFIG[key]);
    return Number.isFinite(value) ? value : DEFAULT_CONFIG[key];
  };
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    bridge_url: String(raw.bridge_url ?? DEFAULT_CONFIG.bridge_url).trim(),
    poll_frequency: number('poll_frequency'),
    low_battery_threshold: number('low_battery_threshold'),
  };
}
