export const GFX = [1, 2, 3].map((id) => ({ id, label: `GFX-${id}` }))

export const GFX_ACTIONS = [
	{ id: 'push', label: 'Push' },
	{ id: 'pull', label: 'Pull' },
	{ id: 'previewShow', label: 'Preview Show' },
	{ id: 'previewHide', label: 'Preview Hide' },
]

export const MEDIA_ACTIONS = [
	{ id: 'playFull', label: 'Play Full Clip' },
	{ id: 'playInOut', label: 'Play In to Out Point' },
	{ id: 'pause', label: 'Pause' },
]

export const MASTERS = [
	{ id: 'str', label: 'Stream' },
	{ id: 'rec', label: 'Record' },
]

export const outputStates = (name) => [
	{ id: 'started', label: `${name} Started` },
	{ id: 'transitioning', label: 'Transitioning States' },
	{ id: 'stopped', label: `${name} Stopped` },
]

// Inputs can arrive in any order, so some may still be missing
export const inputChoices = (inputs) =>
	inputs.map(({ name }, i) => ({ id: i + 1, label: `${i + 1}: ${name}` })).filter(Boolean)

export const mediaChoices = (inputs) => inputChoices(inputs).filter(({ id }) => inputs[id - 1].media)

/** The inputs are only known once connected, so other numbers are allowed */
export const inputOption = (choices, label = 'Input', id = 'input') => ({
	type: 'dropdown',
	id,
	label,
	default: choices[0]?.id ?? 1,
	choices,
	allowCustom: true,
	regex: '/^[1-9]\\d*$/',
})

export const dropdown = (id, label, choices) => ({ type: 'dropdown', id, label, default: choices[0].id, choices })
