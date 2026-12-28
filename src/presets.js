import { combineRgb } from '@companion-module/base'
import { GFX, inputChoices, MASTERS, mediaChoices } from './choices.js'
import { HEADPHONES_BLUE, LIVE_RED, MUTE_RED, PREVIEW_GREEN, WHITE } from './feedbacks.js'
import * as icons from './icons.js'

const BLACK = combineRgb(0, 0, 0)
const DARK_BLUE = combineRgb(0, 0, 50)
const GREY = combineRgb(200, 200, 200)
const YELLOW = combineRgb(200, 200, 0)

const local = (name) => ({ isExpression: true, value: `$(local:${name})` })
const act = (actionId, options = {}) => ({ actionId, options })
const when = (feedbackId, options, style) => ({ feedbackId, options, style })

/** With more than one action, each press runs the next one */
const button = (name, style, actions, feedbacks = [], variable) => ({
	type: 'simple',
	name,
	style: { size: 14, color: WHITE, bgcolor: BLACK, ...style },
	steps: actions.map((action) => ({ down: [action], up: [] })),
	feedbacks,
	localVariables: variable ? [{ variableType: 'simple', variableName: variable, startupValue: 1 }] : [],
})

const icon = (png64, bgcolor = BLACK) => ({ png64, bgcolor, alignment: 'center:bottom' })

export function getPresets(studio, label) {
	const inputVariable = (name) => `$(${label}:input_$(local:input)_${name})`
	const mediaVariable = `$(${label}:input_$(local:media)_name)`
	const input = local('input')
	const gfx = local('gfx')
	const media = local('media')

	const inputPresets = {
		setPreviewSource: button(
			'Set preview source',
			{ text: `PVW\\n${inputVariable('name')}`, alignment: 'center:top', bgcolor: combineRgb(50, 50, 50) },
			[act('setPreviewSrc', { input })],
			[when('previewSource', { input }, PREVIEW_GREEN)],
			'input',
		),
		setProgramSource: button(
			'Set program source',
			{ text: `PGM\\n${inputVariable('name')}`, alignment: 'center:top' },
			[act('setProgramSrc', { input })],
			[when('programSource', { input }, LIVE_RED)],
			'input',
		),
		audioMute: button(
			'Mute',
			{ text: inputVariable('name'), ...icon(icons.SPEAKER_ON) },
			['on', 'off'].map((muteAction) => act('inputAudioMute', { input, muteAction })),
			[when('inputAudioMute', { input }, { ...MUTE_RED, png64: icons.SPEAKER_OFF })],
			'input',
		),
		audioHeadphones: button(
			'Headphones',
			{ text: inputVariable('name'), ...icon(icons.HEADPHONES_OFF, DARK_BLUE) },
			[1, 0].map((audioHeadphoneAction) => act('inputAudioHeadphones', { input, audioHeadphoneAction })),
			[when('inputAudioHeadphones', { input }, { ...HEADPHONES_BLUE, png64: icons.HEADPHONES_ON })],
			'input',
		),
		audioToPgm: button(
			'Audio always to program',
			{ text: `AUDIO\\n${inputVariable('name')}` },
			[act('inputAudioOnPgm', { input, audioOnPgmAction: 1 })],
			[
				when('inputAudioToPgm', { input, audioToPgmState: 0 }, { bgcolor: combineRgb(60, 60, 60) }),
				when('inputAudioToPgm', { input, audioToPgmState: 1 }, { bgcolor: LIVE_RED.bgcolor }),
				when('inputAudioToPgm', { input, audioToPgmState: 2 }, { bgcolor: YELLOW, color: combineRgb(40, 40, 40) }),
			],
			'input',
		),
		audioVolume: button(
			'Set volume to 0',
			{ text: `VOL\\n${inputVariable('name')}\\n${inputVariable('volume_db')} dB` },
			[act('setAudioVolume', { input, volume: 0 })],
			[{ feedbackId: 'inputAudioVolume', options: { input, value: false } }],
			'input',
		),
		audioGain: button(
			'Set gain to 0',
			{ text: `GAIN\\n${inputVariable('name')}\\n${inputVariable('gain')}` },
			[act('setAudioGain', { input, gain: 0 })],
			[],
			'input',
		),
	}

	const gfxPresets = {
		pushGFX: button(
			'Push',
			{ text: 'GFX-$(local:gfx)', ...icon(icons.PUSH_COLOR) },
			[act('controlGFX', { gfx, gfxAction: 'push' })],
			[
				when('gfxPushed', { gfx }, { png64: icons.PUSH }),
				when('gfxCanPush', { gfx, blink: true }, { png64: icons.PUSH, color: YELLOW }),
			],
			'gfx',
		),
		pullGFX: button(
			'Pull',
			{ text: 'GFX-$(local:gfx)', ...icon(icons.PULL) },
			[act('controlGFX', { gfx, gfxAction: 'pull' })],
			[
				when('gfxPushed', { gfx }, { png64: icons.PULL_COLOR, bgcolor: combineRgb(100, 0, 0) }),
				when('gfxPulled', { gfx }, { png64: icons.PULL }),
			],
			'gfx',
		),
		previewGFX: button(
			'Preview',
			{ text: 'GFX-$(local:gfx)', ...icon(icons.PREVIEW) },
			['previewShow', 'previewHide'].map((gfxAction) => act('controlGFX', { gfx, gfxAction })),
			[when('gfxPreview', { gfx }, { png64: icons.PREVIEW_COLOR, bgcolor: combineRgb(0, 100, 0) })],
			'gfx',
		),
	}

	const mediaButton = (name, text, mediaAction, colours) =>
		button(
			name,
			{ text: `${mediaVariable}\\n${text}`, bgcolor: DARK_BLUE },
			[act('controlMedia', { media, mediaAction })],
			Object.entries(colours).map(([state, bgcolor]) => when('mediaState', { media, mediaAction: state }, { bgcolor })),
			'media',
		)
	const mediaPresets = {
		mediaPlayFull: mediaButton('Play full clip', 'Play Full', 'playFull', {
			playFull: combineRgb(0, 0, 204),
			pause: combineRgb(0, 0, 104),
		}),
		mediaPlayInOut: mediaButton('Play from in to out', 'Play InOut', 'playInOut', {
			playInOut: combineRgb(100, 0, 204),
			pause: combineRgb(50, 0, 104),
		}),
		mediaPause: mediaButton('Pause', 'Pause', 'pause', {
			playInOut: combineRgb(50, 50, 50),
			playFull: combineRgb(50, 50, 54),
			pause: combineRgb(200, 200, 40),
		}),
	}

	const masterPresets = {}
	for (const { id: master, label: name } of MASTERS) {
		masterPresets[`masterMute_${master}`] = button(
			`${name} mute`,
			{ text: `${name}\\nMUTE`, ...icon(icons.SPEAKER_ON) },
			[1, 0].map((muteAction) => act('masterAudioMute', { master, muteAction })),
			[when('masterAudioMute', { master }, { ...MUTE_RED, png64: icons.SPEAKER_OFF })],
		)
		masterPresets[`masterHeadphones_${master}`] = button(
			`${name} headphones`,
			{ text: name, ...icon(icons.HEADPHONES_OFF, DARK_BLUE) },
			[1, 0].map((audioHeadphoneAction) => act('masterAudioHeadphones', { master, audioHeadphoneAction })),
			[when('masterAudioHeadphones', { master }, { ...HEADPHONES_BLUE, png64: icons.HEADPHONES_ON })],
		)
	}

	const transitionStyle = { size: 24, color: BLACK, bgcolor: GREY }
	const transitionPresets = {
		executeCut: button('Cut', { text: 'CUT', ...transitionStyle }, [act('transitionCut')]),
		executeAuto: button('Auto', { text: 'AUTO', ...transitionStyle }, [act('transitionAuto')]),
		executeFTB: button(
			'Fade to black',
			{ text: 'Fade to Black', color: BLACK, bgcolor: combineRgb(100, 100, 100) },
			['fadeOut', 'fadeIn'].map((action) => act('fadeToBlack', { action })),
			[when('fadeToBlack', {}, { bgcolor: LIVE_RED.bgcolor })],
		),
	}

	const outputButton = (name, startedText, actions, feedbackId, option) =>
		button(name, { text: name, size: 18, bgcolor: combineRgb(0, 150, 0) }, actions, [
			when(feedbackId, { [option]: 'transitioning' }, { text: 'Transitioning', bgcolor: YELLOW }),
			when(feedbackId, { [option]: 'started' }, { text: startedText, bgcolor: LIVE_RED.bgcolor }),
		])
	const systemPresets = {
		toggleStreaming: outputButton(
			'Stream',
			'Stream Started',
			['startStream', 'stopStream'].map((streamAction) => act('controlStream', { streamAction })),
			'streamState',
			'stateStream',
		),
		toggleRecording: outputButton(
			'Record',
			'Recording',
			['startRecord', 'stopRecord'].map((recordAction) => act('controlRecord', { recordAction })),
			'recordState',
			'stateRecord',
		),
	}

	const templates = (presets, variable, templateValues) =>
		Object.entries(presets).map(([presetId, { name }]) => ({
			id: presetId,
			name,
			type: 'template',
			presetId,
			templateVariableName: variable,
			templateValues,
		}))
	const values = (choices) => choices.map(({ id, label: name }) => ({ name, value: id }))
	const inputs = values(inputChoices(studio.inputs))
	const [previewSource, programSource, ...audio] = templates(inputPresets, 'input', inputs)
	const players = values(mediaChoices(studio.inputs))

	const structure = [
		{ id: 'transitions', name: 'Transitions', definitions: Object.keys(transitionPresets) },
		{
			id: 'gfx',
			name: 'GFX',
			definitions: templates(gfxPresets, 'gfx', values(GFX)),
		},
		{ id: 'master', name: 'Master Audio', definitions: Object.keys(masterPresets) },
		{ id: 'system', name: 'System', definitions: Object.keys(systemPresets) },
	]
	const presets = { ...transitionPresets, ...gfxPresets, ...masterPresets, ...systemPresets }
	if (inputs.length > 0) {
		structure.unshift({ id: 'buses', name: 'Pgm/Pvw Bus', definitions: [previewSource, programSource] })
		structure.push({ id: 'audio', name: 'Audio', definitions: audio })
		Object.assign(presets, inputPresets)
	}
	if (players.length > 0) {
		structure.push({ id: 'media', name: 'Media', definitions: templates(mediaPresets, 'media', players) })
		Object.assign(presets, mediaPresets)
	}
	return { structure, presets }
}
