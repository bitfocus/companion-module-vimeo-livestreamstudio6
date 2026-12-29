# Vimeo Livestream Studio 6

Controls Livestream Studio 6 over the network. Developed against version 6.8.20.

## Setup

1. Enter the address of the computer that runs Livestream Studio. Use 127.0.0.1 if it's the same computer. Leave the port at 9923.
2. In the settings of Livestream Studio, open **Hardware Control** and turn on **Allow Incoming Connections**.
3. Companion appears under **Pending Connections**. Click **Allow**.

## Actions

- **Buses:** choose the preview and program source, cut, auto transition, and fade to black.
- **GFX:** push, pull, and show or hide in preview, for stacks 1 to 3.
- **Media:** play the full clip, play from the in to the out point, and pause.
- **Audio inputs:** volume, gain, mute, headphones, and audio to program.
- **Audio masters:** volume, mute and headphones for the stream and the recording.
- **Output:** start and stop recording and streaming.

Inputs can be chosen from a list once Companion is connected. They are numbered from 1.
Volume goes from -60000 to 10000, and gain from 0 to 10000.

## Feedbacks

There are feedbacks for the preview and program source, GFX stacks, media players, fade to black, input and master audio, streaming and recording.

**Audio Input: Volume** and **Audio Master: Volume** color the button by level.
With **Show the actual dB Value**, they also replace the text with the name and the level.
To keep your own text, turn that off and use a variable instead.

## Variables

| Variable                              | Value                                                                                     |
| ------------------------------------- | ----------------------------------------------------------------------------------------- |
| `status`                              | Connected, Not Connected or Error                                                         |
| `pgmSource`, `pvwSource`              | Number of the program or preview input                                                    |
| `input_1_name`                        | Name of an input                                                                          |
| `input_1_volume`, `input_1_volume_db` | Volume, as a level or in dB                                                               |
| `input_1_gain`                        | Gain                                                                                      |
| `input_1_mute`                        | true or false                                                                             |
| `GFX_1_active`, `GFX_1_preview`       | true or false                                                                             |
| `GFX_1_state`                         | pushed or pulled                                                                          |
| `media_0_state`                       | playFull, playInOut or pause. Media players are numbered from 0, so `media_0` is input 1. |
| `streamVolume`, `streamVolume_db`     | Stream master volume                                                                      |
| `recordVolume`, `recordVolume_db`     | Record master volume                                                                      |
| `streaming`, `recording`              | started, stopped or transitioning                                                         |

## Limits

Livestream Studio doesn't offer everything over the network. For example, these aren't possible:

- changing the contents or layers of a GFX stack
- choosing the clip in a media input
- changing the style of the auto transition
- showing the remaining time of a clip, or stream quality
