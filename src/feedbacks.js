import { combineRgb } from '@companion-module/base'
import {
	dropdown,
	GFX,
	inputChoices,
	inputOption,
	MASTERS,
	MEDIA_ACTIONS,
	mediaChoices,
	outputStates,
} from './choices.js'
import * as icons from './icons.js'
import { toDecibels } from './studio.js'

export const WHITE = combineRgb(255, 255, 255)
export const LIVE_RED = { color: WHITE, bgcolor: combineRgb(200, 0, 0) }
export const PREVIEW_GREEN = { color: WHITE, bgcolor: combineRgb(0, 175, 0) }
export const MUTE_RED = { bgcolor: combineRgb(150, 0, 0) }
export const HEADPHONES_BLUE = { bgcolor: combineRgb(0, 0, 150) }

const colour = (id, label, defaultValue) => ({ type: 'colorpicker', id, label, default: defaultValue })
const checkbox = (id, label, defaultValue) => ({ type: 'checkbox', id, label, default: defaultValue })

const LEVEL_OPTIONS = [
	{
		...checkbox('value', 'Show the actual dB Value', false),
		description: 'Replaces the text of the button with the name and the level',
	},
	checkbox('colortxt', 'Color Text', true),
	checkbox('colorbg', 'Color Background', false),
	colour('colorbase', 'Base Text Color', WHITE),
	colour('color', 'Color above -1 dB', combineRgb(255, 0, 0)),
	colour('color1', 'Color below -1 dB', combineRgb(255, 255, 0)),
	colour('color6', 'Color below -6 dB', combineRgb(0, 255, 0)),
	colour('color18', 'Color below -18 dB', combineRgb(0, 192, 0)),
	colour('color36', 'Color below -36 dB', combineRgb(0, 128, 0)),
]

function levelStyle(name, level, options) {
	if (level === undefined) return {}
	const text = toDecibels(level)
	const decibels = Number(text)
	let levelColour = options.color36
	if (decibels > -1) levelColour = options.color
	else if (decibels > -6) levelColour = options.color1
	else if (decibels > -18) levelColour = options.color6
	else if (decibels > -36) levelColour = options.color18

	const style = { color: options.colortxt ? levelColour : options.colorbase }
	if (options.colorbg) style.bgcolor = levelColour
	if (options.value) style.text = `${name}\\n${text} dB`
	return style
}

export function getFeedbacks(instance) {
	const input = inputOption(inputChoices(instance.studio.inputs), 'Select Input')
	const media = inputOption(mediaChoices(instance.studio.inputs), 'Select Media Source', 'media')
	const gfx = dropdown('gfx', 'Select GFX stack', GFX)
	const master = dropdown('master', 'Select Master', MASTERS)

	const boolean = (name, description, defaultStyle, options, test) => ({
		type: 'boolean',
		name,
		description,
		defaultStyle,
		options,
		callback: (feedback) => !!instance.studio && !!test(instance.studio, feedback.options),
	})
	// Inputs and GFX stacks are numbered from 0 in the protocol
	const inputOf = (studio, o) => studio.inputs[Number(o.input) - 1]
	const mediaOf = (studio, o) => studio.inputs[Number(o.media) - 1]?.media
	const gfxOf = (studio, o) => studio.gfx[Number(o.gfx) - 1]

	return {
		previewSource: boolean(
			'Preview Source',
			'Change colors if source is in Preview Bus',
			PREVIEW_GREEN,
			[input],
			(studio, o) => studio.preview === Number(o.input) - 1,
		),
		programSource: boolean(
			'Program Source',
			'Change colors if source is in Program Bus',
			LIVE_RED,
			[input],
			(studio, o) => studio.program === Number(o.input) - 1,
		),
		gfxActive: boolean(
			'GFX Not Active',
			'Change colors if a GFX stack is Not Active (Off)',
			{ color: combineRgb(60, 60, 60) },
			[gfx],
			(studio, o) => gfxOf(studio, o)?.active === false,
		),
		gfxCanPush: boolean(
			'GFX Push Enabled',
			'Change colors if a GFX stack is able to be pushed',
			{ color: combineRgb(200, 200, 0) },
			[gfx, checkbox('blink', 'Blink?', false)],
			(studio, o) => gfxOf(studio, o)?.canPush && (!o.blink || instance.blinkOn),
		),
		gfxPushed: boolean(
			'GFX Pushed',
			'Change colors if a GFX stack is Pushed',
			LIVE_RED,
			[gfx],
			(studio, o) => gfxOf(studio, o)?.state === 'pushed',
		),
		gfxPulled: boolean(
			'GFX Pulled',
			'Change colors if a GFX stack is Pulled',
			{ color: combineRgb(200, 200, 0), png64: icons.PULL },
			[gfx],
			(studio, o) => gfxOf(studio, o)?.state === 'pulled',
		),
		gfxPreview: boolean(
			'GFX In Preview',
			'Change colors if a GFX stack is in Preview',
			{ color: combineRgb(0, 200, 0), png64: icons.PREVIEW_COLOR },
			[gfx],
			(studio, o) => gfxOf(studio, o)?.preview,
		),
		mediaState: boolean(
			'Media state',
			'Change style based on Media input state',
			{ bgcolor: combineRgb(0, 122, 204) },
			[media, dropdown('mediaAction', 'Media State', MEDIA_ACTIONS)],
			(studio, o) => mediaOf(studio, o) === o.mediaAction,
		),
		mediaPaused: boolean(
			'Media Paused',
			'Change style if a Media source is paused',
			{ bgcolor: combineRgb(50, 50, 50) },
			[media],
			(studio, o) => mediaOf(studio, o) === 'pause',
		),
		fadeToBlack: boolean(
			'Fade to Black State',
			'Change style if the program is faded to black',
			LIVE_RED,
			[],
			(studio) => studio.faded,
		),
		inputAudioGain: {
			type: 'advanced',
			name: 'Audio Input: Gain',
			description: 'Show the name and the gain of an input as the button text',
			affectedProperties: ['text'],
			options: [input],
			callback: ({ options }) => {
				const source = instance.studio && inputOf(instance.studio, options)
				return source ? { text: `${source.name}\\n${source.gain}` } : {}
			},
		},
		inputAudioVolume: {
			type: 'advanced',
			name: 'Audio Input: Volume',
			description: 'Change colors based on input audio volume',
			affectedProperties: ['text', 'color', 'bgcolor'],
			options: [input, ...LEVEL_OPTIONS],
			callback: ({ options }) => {
				const source = instance.studio && inputOf(instance.studio, options)
				return levelStyle(source?.name, source?.volume, options)
			},
		},
		inputAudioMute: boolean(
			'Audio Input: Mute',
			'Change style based on input audio mute',
			MUTE_RED,
			[input],
			(studio, o) => inputOf(studio, o)?.mute === 1,
		),
		inputAudioHeadphones: boolean(
			'Audio Input: Headphones',
			'Change style based on input audio to headphones state',
			HEADPHONES_BLUE,
			[input],
			(studio, o) => inputOf(studio, o)?.headphones === 1,
		),
		inputAudioToPgm: boolean(
			'Audio Input: Audio to Program',
			"Change style based on an input's Audio to Program state",
			LIVE_RED,
			[
				input,
				dropdown('audioToPgmState', 'Select Audio to Program state', [
					{ id: 0, label: 'Not Routed to Program (Grey Audio)' },
					{ id: 1, label: 'Always Routed (Red Audio)' },
					{ id: 2, label: 'When Source is live (Yellow Audio)' },
				]),
			],
			(studio, o) => inputOf(studio, o)?.toProgram === Number(o.audioToPgmState),
		),
		masterAudioVolume: {
			type: 'advanced',
			name: 'Audio Master: Volume',
			description: 'Change colors based on master stream audio volume',
			affectedProperties: ['text', 'color', 'bgcolor'],
			options: [master, ...LEVEL_OPTIONS],
			callback: ({ options }) => {
				const label = MASTERS.find(({ id }) => id === options.master)?.label
				return levelStyle(label, instance.studio?.masters[options.master]?.volume, options)
			},
		},
		masterAudioMute: boolean(
			'Audio Master: Mute',
			'Change style based on master audio mute state',
			MUTE_RED,
			[master],
			(studio, o) => studio.masters[o.master]?.mute === 1,
		),
		masterAudioHeadphones: boolean(
			'Audio Master: Headphones',
			'Change style based on master audio to headphones state',
			HEADPHONES_BLUE,
			[master],
			(studio, o) => studio.masters[o.master]?.headphones === 1,
		),
		streamState: boolean(
			'Streaming State',
			'Change style based on streaming state',
			LIVE_RED,
			[dropdown('stateStream', 'Select Streaming state', outputStates('Streaming'))],
			(studio, o) => studio.streaming === o.stateStream,
		),
		recordState: boolean(
			'Recording State',
			'Change style based on recording state',
			LIVE_RED,
			[dropdown('stateRecord', 'Select Record state', outputStates('Recording'))],
			(studio, o) => studio.recording === o.stateRecord,
		),
	}
}
