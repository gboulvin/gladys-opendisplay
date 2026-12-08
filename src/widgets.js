// -----------------------------------------------------------------------------
// Dashboard widget: the battery of every OpenDisplay display, live, plus a
// refresh button. Content is declarative (no HTML); texts are multi-language.
// -----------------------------------------------------------------------------

import { WIDGET_COLORS, createLogger } from '@gladysassistant/integration-sdk';
import { batteryFeatureId, knownDisplays, refreshDisplays } from './devices/index.js';

const logger = createLogger({ name: 'widgets' });

export const DISPLAYS_WIDGET = 'displays_status';
const ACTIONS = { REFRESH: 'refresh' };
// Keeps the content under the widget budget.
const MAX_TILES = 6;

export const WIDGETS = {
  [DISPLAYS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${DISPLAYS_WIDGET}`);
      const displays = knownDisplays();
      const components = [];
      for (const display of displays.slice(0, MAX_TILES)) {
        if (display.battery !== null) {
          // Live tile: follows the states published by the poller.
          components.push({
            type: 'value',
            label: display.name.slice(0, 24),
            icon: 'battery',
            device_feature: batteryFeatureId(gladys, display.id),
          });
        }
      }
      components.push({
        type: 'status',
        items: [
          {
            label: { en: 'Bridge', fr: 'Passerelle', de: 'Bridge', es: 'Puente' },
            icon: 'wifi',
            value: config.bridge_url
              ? { en: 'Configured', fr: 'Configurée', de: 'Konfiguriert', es: 'Configurado' }
              : {
                  en: 'Not configured',
                  fr: 'Non configurée',
                  de: 'Nicht konfiguriert',
                  es: 'Sin configurar',
                },
            color: config.bridge_url ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.WARNING,
          },
          {
            label: { en: 'Displays', fr: 'Écrans', de: 'Displays', es: 'Pantallas' },
            icon: 'monitor',
            value: String(displays.length),
            color: WIDGET_COLORS.NEUTRAL,
          },
        ],
      });
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${DISPLAYS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const count = await refreshDisplays(gladys, config);
        return {
          en: `${count} display(s) refreshed.`,
          fr: `${count} écran(s) rafraîchi(s).`,
          de: `${count} Display(s) aktualisiert.`,
          es: `${count} pantalla(s) actualizada(s).`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
