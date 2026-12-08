// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js. Fields arrive resolved; the returned outputs are scalars declared
// in the manifest. A scene action is never a condition: a failure is reported
// in the outputs, the scene author gates on them.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshDisplays, sendImageToDisplay } from './devices/index.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async send_image(gladys, { fields, config }) {
    logger.info(`Scene action send_image <- ${fields.device}`);
    try {
      await sendImageToDisplay(gladys, fields.device, fields.image_url, config);
      return { sent: true, error: '' };
    } catch (err) {
      logger.error('send_image failed', err);
      return { sent: false, error: err.message };
    }
  },

  async refresh_displays(gladys, { config }) {
    logger.info('Scene action refresh_displays');
    try {
      return { displays: await refreshDisplays(gladys, config), error: '' };
    } catch (err) {
      logger.error('refresh_displays failed', err);
      return { displays: 0, error: err.message };
    }
  },
};
