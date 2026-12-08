// -----------------------------------------------------------------------------
// Entry point of the OpenDisplay integration: SDK wiring only. The logic lives
// in src/ (bridge client, devices, scene actions, widgets).
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, pollDisplays, refreshDisplays } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Read the displays from the bridge, then (re)publish the devices.
// publishDiscoveredDevices is idempotent (upsert by external_id).
async function syncDisplays() {
  await refreshDisplays(gladys, config);
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys));
}

async function reportStatus() {
  if (!config.bridge_url) {
    await gladys.setConnectionStatus(false, {
      en: 'Set the bridge URL in the configuration.',
      fr: "Renseignez l'URL de la passerelle dans la configuration.",
      de: 'Geben Sie die Bridge-URL in der Konfiguration an.',
      es: 'Indique la URL del puente en la configuración.',
    });
    return;
  }
  try {
    await syncDisplays();
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Bridge unreachable', err);
    await gladys.setConnectionStatus(false, {
      en: 'The OpenDisplay bridge does not answer.',
      fr: 'La passerelle OpenDisplay ne répond pas.',
      de: 'Die OpenDisplay-Bridge antwortet nicht.',
      es: 'El puente de OpenDisplay no responde.',
    });
  }
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the displays');
  if (!config.bridge_url) {
    await gladys.publishDiscoveredDevices([]);
    return;
  }
  await syncDisplays();
});

// --- Polling: battery levels -------------------------------------------------
gladys.onPoll(async () => {
  if (!config.bridge_url) {
    return;
  }
  if (!(await pollDisplays(gladys, config))) {
    logger.debug('onPoll skipped (not due)');
  }
});

// --- Manifest action: test the bridge ----------------------------------------
gladys.onAction('test_bridge', async () => {
  const count = await refreshDisplays(gladys, config);
  return {
    en: `Bridge OK: ${count} display(s) found.`,
    fr: `Passerelle OK : ${count} écran(s) trouvé(s).`,
    de: `Bridge OK: ${count} Display(s) gefunden.`,
    es: `Puente OK: ${count} pantalla(s) encontrada(s).`,
  };
});

// --- Scene actions (the trigger is fired by the poller) ----------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config }),
  );
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await reportStatus();
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await reportStatus();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the OpenDisplay integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
