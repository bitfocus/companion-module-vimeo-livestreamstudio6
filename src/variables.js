import pkg from '../package.json' with { type: 'json' }
import { toDecibels } from './studio.js'

const decibels = (level) => (level === undefined ? undefined : toDecibels(level))
const oneBased = (id) => (id === undefined ? undefined : id + 1)

/** Name and value of every variable */
export function getVariables(studio, status) {
	const variables = {
		version: ['Vimeo Livestream Studio module version number', pkg.version],
		status: ['Connection status of this Studio instance', status],
		pvwSource: ['Preview bus Source', oneBased(studio.preview)],
		pgmSource: ['Program bus Source', oneBased(studio.program)],
		streamVolume: ['Master stream volume level', studio.masters.str.volume],
		streamVolume_db: ['Master stream volume in dB', decibels(studio.masters.str.volume)],
		recordVolume: ['Master record volume level', studio.masters.rec.volume],
		recordVolume_db: ['Master record volume in dB', decibels(studio.masters.rec.volume)],
		streaming: ['Livestream Studio Streaming state', studio.streaming],
		recording: ['Livestream Studio Recording state', studio.recording],
	}
	studio.inputs.forEach((input, i) => {
		const id = `input_${i + 1}`
		const label = `Input ${i + 1}`
		variables[`${id}_name`] = [`${label} Name`, input.name]
		variables[`${id}_volume`] = [`${label} Volume`, input.volume]
		variables[`${id}_volume_db`] = [`${label} Volume in dB`, decibels(input.volume)]
		variables[`${id}_gain`] = [`${label} Input Gain`, input.gain]
		variables[`${id}_mute`] = [`${label} Input Mute`, input.mute === 1]
		// Unlike the others, these have always been numbered from 0
		if (input.media) variables[`media_${i}_state`] = [`Media ${label}: ${input.name} state`, input.media]
	})
	studio.gfx.forEach((gfx, i) => {
		variables[`GFX_${i + 1}_active`] = [`GFX-${i + 1} Active`, gfx.active]
		variables[`GFX_${i + 1}_state`] = [`GFX-${i + 1} State`, gfx.state]
		variables[`GFX_${i + 1}_preview`] = [`GFX-${i + 1} Preview`, gfx.preview]
	})
	return variables
}
