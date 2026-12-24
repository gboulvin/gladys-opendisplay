# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-08

### Added

- First version of the OpenDisplay integration: one device per e-paper display, with its battery level, read through a local HTTP bridge.
- `Battery low` scene trigger, `Send an image to a display` and `Refresh the displays` scene actions, `E-paper displays` dashboard widget.
- Manifest texts and documentation in English, French, German and Spanish.

### Removed

- The demo devices, weather driver and demo scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-opendisplay/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-opendisplay/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-opendisplay/releases/tag/v1.1.0
