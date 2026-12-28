const isNumeric = (value) => value !== '' && value !== null && !Number.isNaN(Number(value))

/** Inputs and GFX stacks were numbered from 0, and could be saved as a list with one number */
function numberFromOne(options) {
	let changed = false
	for (const id of ['input', 'gfx', 'media']) {
		const option = options[id]
		if (!option || option.isExpression) continue
		const value = Array.isArray(option.value) ? option.value[0] : option.value
		if (value === undefined || !isNumeric(value)) continue
		option.value = Number(value) + 1
		changed = true
	}
	return changed
}

// The old ready-made buttons used values that weren't among the choices
const REPLACED_VALUES = {
	inputAudioMute: ['muteAction', { 0: 'off', 1: 'on' }],
	inputAudioHeadphones: ['audioHeadphoneAction', { 2: 0 }],
	inputAudioOnPgm: ['audioOnPgmAction', { always: 1 }],
}

function replaceValue({ actionId, options }) {
	const [id, values] = REPLACED_VALUES[actionId] ?? []
	const option = options[id]
	if (!option || option.isExpression || !(option.value in values)) return false
	option.value = values[option.value]
	return true
}

// Companion counts how many of these have run, so only ever append to this list
export const UpgradeScripts = [
	// 2.0.0
	(_context, { actions, feedbacks }) => ({
		updatedConfig: null,
		updatedActions: actions.filter((action) => [numberFromOne(action.options), replaceValue(action)].includes(true)),
		updatedFeedbacks: feedbacks.filter((feedback) => numberFromOne(feedback.options)),
	}),
]
