import {
	dropdown,
	GFX,
	GFX_ACTIONS,
	inputChoices,
	inputOption,
	MASTERS,
	MEDIA_ACTIONS,
	mediaChoices,
} from './choices.js'

const number = (id, label, min, max) => ({ type: 'number', id, label, default: 0, min, max, step: 1, asInteger: true })
const volume = number('volume', 'Volume Level (-60000 to 10000)', -60000, 10000)
const increment = number('increment', 'Increment (-60000 to +60000)', -60000, 60000)
const master = dropdown('master', 'Master', MASTERS)
const headphones = dropdown('audioHeadphoneAction', 'Action', [
	{ id: 0, label: 'Headphone Off' },
	{ id: 1, label: 'Headphone On' },
])

export function getActions(instance) {
	const input = inputOption(inputChoices(instance.studio.inputs))
	const media = inputOption(mediaChoices(instance.studio.inputs), 'Media Player Source', 'media')

	const action = (name, options, callback, description) => ({
		name,
		description,
		options,
		callback: (event) => {
			if (instance.studio) callback(instance.studio, event.options)
		},
	})
	// Inputs are numbered from 0 in the protocol
	const inputAction = (name, options, callback, description) =>
		action(name, [input, ...options], (studio, o) => callback(studio, Number(o.input) - 1, o), description)

	return {
		setPreviewSrc: inputAction('Set Preview Bus Source', [], (studio, id) => studio.setPreview(id)),
		setProgramSrc: inputAction('Set Program Bus Source', [], (studio, id) => studio.setProgram(id)),
		controlGFX: action(
			'Control GFX Sources',
			[dropdown('gfx', 'GFX Source', GFX), dropdown('gfxAction', 'Action', GFX_ACTIONS)],
			(studio, o) => studio.controlGfx(Number(o.gfx) - 1, o.gfxAction),
		),
		controlMedia: action(
			'Control Media Sources',
			[media, dropdown('mediaAction', 'Action', MEDIA_ACTIONS)],
			(studio, o) => studio.controlMedia(Number(o.media) - 1, o.mediaAction),
		),
		transitionCut: action('Transition: Cut', [], (studio) => studio.cut()),
		transitionAuto: action('Transition Auto', [], (studio) => studio.autoTransition()),
		fadeToBlack: action(
			'Transition: Fade to Black',
			[
				dropdown('action', 'Action', [
					{ id: 'fadeIn', label: 'Fade In (show the program)' },
					{ id: 'fadeOut', label: 'Fade Out (to black)' },
				]),
			],
			(studio, o) => (o.action === 'fadeIn' ? studio.fadeFromBlack() : studio.fadeToBlack()),
		),
		setAudioVolume: inputAction('Audio Input: Set Volume', [volume], (studio, id, o) =>
			studio.setInputVolume(id, o.volume),
		),
		setAudioVolumeIncrement: inputAction('Audio Input: Adjust Volume by Increment', [increment], (studio, id, o) =>
			studio.adjustInputVolume(id, o.increment),
		),
		setAudioGain: inputAction(
			'Audio Input: Set Gain',
			[number('gain', 'Gain Level (0 to 10000)', 0, 10000)],
			(studio, id, o) => studio.setInputGain(id, o.gain),
		),
		inputAudioMute: inputAction(
			'Audio Input: Set Mute',
			[
				dropdown('muteAction', 'Action', [
					{ id: 'on', label: 'Mute On' },
					{ id: 'off', label: 'Mute Off' },
				]),
			],
			(studio, id, o) => studio.setInputMute(id, o.muteAction === 'on' ? 1 : 0),
		),
		inputAudioOnPgm: inputAction(
			'Audio Input: Set Audio to Program',
			[
				dropdown('audioOnPgmAction', 'Action', [
					{ id: 1, label: 'Always On (Audio button RED)' },
					{ id: 2, label: 'On when source in Program (Audio button YELLOW)' },
					{ id: 0, label: 'Audio Off (Audio Button Off)' },
				]),
			],
			(studio, id, o) => studio.setInputToProgram(id, o.audioOnPgmAction),
			'The same as the AUDIO button in Livestream Studio',
		),
		inputAudioHeadphones: inputAction('Audio Input: Set Headphones', [headphones], (studio, id, o) =>
			studio.setInputHeadphones(id, o.audioHeadphoneAction),
		),
		setMasterVolume: action('Audio Master: Set Volume', [master, volume], (studio, o) =>
			studio.controlMaster(o.master, 'setVolume', o.volume),
		),
		setMasterVolumeIncrement: action('Audio Master: Adjust Volume by Increment', [master, increment], (studio, o) =>
			studio.controlMaster(o.master, 'adjustVolume', o.increment),
		),
		masterAudioMute: action(
			'Audio Master: Set Mute',
			[
				master,
				dropdown('muteAction', 'Action', [
					{ id: 0, label: 'Mute Off' },
					{ id: 1, label: 'Mute On' },
				]),
			],
			(studio, o) => studio.controlMaster(o.master, 'mute', o.muteAction),
		),
		masterAudioHeadphones: action('Audio Master: Set Headphones', [master, headphones], (studio, o) =>
			studio.controlMaster(o.master, 'headphones', o.audioHeadphoneAction),
		),
		controlRecord: action(
			'Control Recording',
			[
				dropdown('recordAction', 'Action', [
					{ id: 'startRecord', label: 'Start Recording' },
					{ id: 'stopRecord', label: 'Stop Recording' },
				]),
			],
			(studio, o) => studio.setRecording(o.recordAction === 'startRecord'),
		),
		controlStream: action(
			'Control Streaming',
			[
				dropdown('streamAction', 'Action', [
					{ id: 'startStream', label: 'Start Streaming' },
					{ id: 'stopStream', label: 'Stop Streaming' },
				]),
			],
			(studio, o) => studio.setStreaming(o.streamAction === 'startStream'),
		),
	}
}
