// -----------------------------------------------------------------------------
// Client of the local OpenDisplay bridge.
//
// OpenDisplay tags speak Bluetooth Low Energy, which a sandboxed container
// cannot reach: a small bridge on the home network (a Bluetooth proxy next to
// the tags) exposes them over HTTP. The contract this integration expects:
//
//   GET  {bridge}/displays            -> [{ id, name?, width?, height?,
//                                           battery_percent? }]
//   POST {bridge}/displays/{id}/image -> the image bytes (PNG or JPEG) as body,
//                                        its MIME type as Content-Type
//
// Everything stays on the local network. The bridge address is user input:
// only http(s) is accepted.
// -----------------------------------------------------------------------------

const REQUEST_TIMEOUT_MS = 20_000;
// An e-paper image is tiny; this only protects the container's memory.
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/bmp', 'image/gif'];

/** Normalize a MAC address / id to the stable `AA:BB:CC:DD:EE:FF` form. */
export function normalizeId(id) {
  const raw = String(id).trim().toUpperCase();
  const hex = raw.replace(/[^0-9A-F]/g, '');
  return hex.length === 12 ? hex.match(/../g).join(':') : raw;
}

function httpUrl(value, what) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${what} is not a valid URL`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`${what} must use http or https`);
  }
  return url;
}

function bridgeBase(config) {
  if (!config.bridge_url) {
    throw new Error('The OpenDisplay bridge URL is not configured');
  }
  return httpUrl(config.bridge_url, 'The bridge URL').href.replace(/\/+$/, '');
}

/** Turn one entry of the bridge into the integration's display shape. */
export function parseDisplay(entry) {
  if (!entry || entry.id === undefined || entry.id === null || entry.id === '') {
    return null;
  }
  const id = normalizeId(entry.id);
  const battery = Number(entry.battery_percent);
  return {
    id,
    name: String(entry.name || `OpenDisplay ${id.slice(-5)}`).slice(0, 60),
    width: Number(entry.width) || null,
    height: Number(entry.height) || null,
    battery:
      entry.battery_percent === undefined || entry.battery_percent === null
        ? null
        : Number.isFinite(battery)
          ? Math.min(100, Math.max(0, Math.round(battery)))
          : null,
  };
}

/** List the displays the bridge sees. */
export async function listDisplays(config) {
  const response = await fetch(`${bridgeBase(config)}/displays`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`The bridge answered HTTP ${response.status}`);
  }
  const body = await response.json();
  if (!Array.isArray(body)) {
    throw new Error('The bridge answered an unexpected list of displays');
  }
  return body.map(parseDisplay).filter(Boolean);
}

/** Download the image to show, refusing anything that is not a small image. */
export async function fetchImage(imageUrl) {
  const url = httpUrl(imageUrl, 'The image URL');
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`The image server answered HTTP ${response.status}`);
  }
  const type = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (!IMAGE_TYPES.includes(type)) {
    throw new Error(`Unsupported image type "${type}"`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) {
    throw new Error(`The image must weigh between 1 byte and ${MAX_IMAGE_BYTES} bytes`);
  }
  return { bytes, type };
}

/** Send an image to one display through the bridge. */
export async function sendImage(config, displayId, image) {
  const response = await fetch(
    `${bridgeBase(config)}/displays/${encodeURIComponent(displayId)}/image`,
    {
      method: 'POST',
      headers: { 'Content-Type': image.type },
      body: image.bytes,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  if (!response.ok) {
    throw new Error(`The bridge refused the image (HTTP ${response.status})`);
  }
}
