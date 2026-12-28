# Changelog

All notable changes to this module are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this module uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0]

Requires Companion 5.1 or later. Existing buttons keep working.

### Added

- Variables with the input and master volumes in dB.
- Options can use variables and expressions.
- Hostnames can be used as the address.

### Changed

- Moved to the current Companion module API.
- Inputs and GFX stacks are numbered from 1 in actions and feedbacks. Existing buttons are converted.
- The volume and gain feedbacks replace the button text with the name and the level, instead of adding the level to your text.
- The input mute variables are always true or false.

### Fixed

- The input variables stayed empty.
- The mute action for inputs sent a command in the wrong format.
- The Media Paused feedback didn't work after a clip was paused.
- Fade to Black was shown as active before Livestream Studio had reported it.
- The ready-made buttons for headphones, audio to program and fade to black sent the wrong command.
- Input names with a colon were cut off.

## [1.0.0]

- Initial release.
