import { InstanceBase, InstanceStatus } from '@companion-module/base'
import { getActions } from './actions.js'
import { DEFAULTS, getConfigFields } from './config.js'
import { getFeedbacks } from './feedbacks.js'
import { getPresets } from './presets.js'
import { Studio } from './studio.js'
import { UpgradeScripts } from './upgrades.js'
import { getVariables } from './variables.js'

export { UpgradeScripts }

const BLINK_INTERVAL = 1000

export default class LivestreamStudioInstance extends InstanceBase {
	/** @type {Studio | undefined} */
	studio
	blinkOn = false

	#blinkTimer
	#statusText = 'Not Connected'

	async init(config) {
		await this.configUpdated(config)
	}

	async configUpdated(config) {
		await this.destroy()
		this.#statusText = 'Not Connected'
		this.updateStatus(InstanceStatus.Connecting)
		this.studio = new Studio(
			{ host: config.host, port: config.port || DEFAULTS.port, verbose: !!config.verbose },
			{
				onStatus: (status, message) => this.#updateStatus(status, message),
				onLog: (level, message) => this.log(level, message),
				onInputs: () => this.#define(),
				onChange: (feedbacks) => this.#update(feedbacks),
			},
		)
		this.#define()
	}

	async destroy() {
		this.studio?.destroy()
		this.studio = undefined
		clearInterval(this.#blinkTimer)
		this.#blinkTimer = undefined
	}

	getConfigFields() {
		return getConfigFields()
	}

	/** The choices, variables and presets depend on the inputs */
	#define() {
		this.setActionDefinitions(getActions(this))
		this.setFeedbackDefinitions(getFeedbacks(this))
		const { structure, presets } = getPresets(this.studio, this.label)
		this.setPresetDefinitions(structure, presets)

		const variables = Object.entries(getVariables(this.studio, this.#statusText))
		this.setVariableDefinitions(Object.fromEntries(variables.map(([id, [name]]) => [id, { name }])))
		this.#updateVariables()
		this.#updateBlinking()
		this.checkAllFeedbacks()
	}

	#update(feedbacks) {
		this.#updateVariables()
		if (feedbacks.includes('gfxCanPush')) this.#updateBlinking()
		this.checkFeedbacks(...feedbacks)
	}

	#updateVariables() {
		const variables = Object.entries(getVariables(this.studio, this.#statusText))
		this.setVariableValues(Object.fromEntries(variables.map(([id, [, value]]) => [id, value])))
	}

	#updateStatus(status, message) {
		this.updateStatus(status, message)
		if (status === InstanceStatus.Ok) this.#statusText = 'Connected'
		else if (status === InstanceStatus.ConnectionFailure) this.#statusText = 'Error'
		else this.#statusText = 'Not Connected'
		this.setVariableValues({ status: this.#statusText })
	}

	#updateBlinking() {
		const needed = this.studio.gfx.some(({ canPush }) => canPush)
		if (needed === !!this.#blinkTimer) return
		clearInterval(this.#blinkTimer)
		this.#blinkTimer = undefined
		this.blinkOn = needed
		if (!needed) return
		this.#blinkTimer = setInterval(() => {
			this.blinkOn = !this.blinkOn
			this.checkFeedbacks('gfxCanPush')
		}, BLINK_INTERVAL)
	}
}
