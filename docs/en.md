# OpenDisplay

OpenDisplay e-paper displays: send images and follow the battery level, all on your local network.

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **OpenDisplay** and click **Install**. Wait for the container to start.

## Configuration

OpenDisplay tags speak Bluetooth Low Energy, which the integration's sandboxed container cannot reach. They are exposed over HTTP by a **bridge** on your local network (for example a Bluetooth proxy next to the tags). In the **Configuration** tab:

- **Bridge URL**: address of the bridge (http or https), then save.
- **Refresh interval**: how often the batteries are read (60 s minimum, 300 s by default).
- **Low battery threshold**: level under which the _Battery low_ trigger fires (20 % by default).
- **Test the bridge** button: checks the address and counts the displays.

The bridge must answer `GET /displays` with a JSON list `[{ "id": "AA:BB:CC:DD:EE:01", "name": "Kitchen", "width": 296, "height": 128, "battery_percent": 80 }]` (only `id` is required), and accept `POST /displays/{id}/image` with the PNG or JPEG bytes as body and its MIME type as `Content-Type`.

## Usage

Run a scan from the **Discovery** tab: each display becomes a device with a **Battery** feature (percentage, with history). Add them to your dashboards.

## Scenes and dashboards

- **Trigger _Battery low_**: fires once when a display drops under the threshold, and again only after its battery went back above it. Variables: display name and battery level.
- **Action _Send an image to a display_**: downloads an image (PNG, JPEG, BMP or GIF, 2 MB maximum, http or https) and sends it to the chosen display. Outputs: `sent` and `error`.
- **Action _Refresh the displays_**: reads the bridge now. Outputs: number of displays and `error`.
- **Widget _E-paper displays_**: live battery level of each display, bridge status and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-opendisplay/issues).
