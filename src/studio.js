import { InstanceStatus, TCPHelper } from '@companion-module/base'

const MEDIA_INPUT = 3
const GFX_COUNT = 3

// Sent many times per second while a fader or transition moves
const HIGH_VOLUME = /^(TrMSp|TrASp|AVC)/
const IGNORED = new Set(['TrAStart', 'TrASp', 'TrMSp'])

const GFX_COMMANDS = { push: 'RGMOS', pull: 'RGMOH', previewShow: 'RGPvS', previewHide: 'RGMPvH' }
const MEDIA_COMMANDS = { playFull: 'RMFP', playInOut: 'RMIOP', pause: 'RMPause' }
const MASTER_COMMANDS = {
	str: { setVolume: 'SSVL', adjustVolume: 'SVL', mute: 'SM', headphones: 'SH' },
	rec: { setVolume: 'SRVL', adjustVolume: 'RVL', mute: 'RM', headphones: 'RH' },
}

const INPUT_EVENTS = {
	AVC: ['volume', 'inputAudioVolume'],
	AGC: ['gain', 'inputAudioGain'],
	AMC: ['mute', 'inputAudioMute'],
	ASC: ['headphones', 'inputAudioHeadphones'],
	AOC: ['toProgram', 'inputAudioToPgm'],
}
const MASTER_EVENTS = {
	SVC: ['str', 'volume', 'masterAudioVolume'],
	SMC: ['str', 'mute', 'masterAudioMute'],
	SSC: ['str', 'headphones', 'masterAudioHeadphones'],
	RVC: ['rec', 'volume', 'masterAudioVolume'],
	RMC: ['rec', 'mute', 'masterAudioMute'],
	RSC: ['rec', 'headphones', 'masterAudioHeadphones'],
}
const GFX_EVENTS = {
	GMOn: [{ active: true }, 'gfxActive'],
	GMOff: [{ active: false }, 'gfxActive'],
	GMPvS: [{ preview: true }, 'gfxPreview'],
	GMPvH: [{ preview: false }, 'gfxPreview'],
	GMOS: [{ state: 'pushed' }, 'gfxPushed', 'gfxPulled'],
	GMOH: [{ state: 'pulled' }, 'gfxPushed', 'gfxPulled'],
}
const MEDIA_EVENTS = { MFP: 'playFull', MIOP: 'playInOut', MPause: 'pause' }
const OUTPUT_EVENTS = {
	Started: 'started',
	Stopped: 'stopped',
	Starting: 'transitioning',
	Stopping: 'transitioning',
}

/** Inputs, media and GFX stacks are numbered from 0 here, as in the protocol */
export class Studio {
	/** @type {{ name: string, volume: number, gain: number, mute: number, headphones: number, toProgram: number, media?: string }[]} */
	inputs = []
	gfx = Array.from({ length: GFX_COUNT }, () => ({}))
	masters = { str: {}, rec: {} }
	/** @type {number | undefined} */
	program
	/** @type {number | undefined} */
	preview
	/** @type {boolean | undefined} */
	faded
	/** @type {string | undefined} */
	streaming
	/** @type {string | undefined} */
	recording

	#tcp
	#events
	#verbose
	#buffer = ''
	#inputsChanged = false
	#changed = new Set()

	/**
	 * @param {{ host: string, port: number, verbose: boolean }} options
	 * @param {{ onStatus: Function, onLog: Function, onInputs: Function, onChange: (feedbacks: string[]) => void }} events
	 */
	constructor({ host, port, verbose }, events) {
		this.#events = events
		this.#verbose = verbose
		if (!host) {
			events.onStatus(InstanceStatus.BadConfig, 'Enter the address of Livestream Studio')
			return
		}
		this.#tcp = new TCPHelper(host, port)
		this.#tcp.on('status_change', (status, message) => events.onStatus(status, message))
		this.#tcp.on('error', (err) => events.onStatus(InstanceStatus.ConnectionFailure, err.message))
		this.#tcp.on('connect', () => (this.#buffer = ''))
		this.#tcp.on('data', (data) => this.#receive(data.toString()))
	}

	destroy() {
		this.#tcp?.destroy()
	}

	setPreview(input) {
		this.#send('SPrI', input)
	}

	setProgram(input) {
		this.#send('SPmI', input)
	}

	/** @param {keyof typeof GFX_COMMANDS} action */
	controlGfx(gfx, action) {
		this.#send(GFX_COMMANDS[action], gfx)
	}

	/** @param {keyof typeof MEDIA_COMMANDS} action */
	controlMedia(input, action) {
		this.#send(MEDIA_COMMANDS[action], input)
	}

	cut() {
		this.#send('RCut')
	}

	autoTransition() {
		this.#send('RAuto')
	}

	fadeFromBlack() {
		this.#send('RFIn')
	}

	fadeToBlack() {
		this.#send('RFOut')
	}

	setInputVolume(input, volume) {
		this.#send('SIVL', input, volume)
	}

	adjustInputVolume(input, change) {
		this.#send('IVL', input, change)
	}

	setInputGain(input, gain) {
		this.#send('SIGL', input, gain)
	}

	setInputMute(input, on) {
		this.#send('IAM', input, on)
	}

	setInputToProgram(input, mode) {
		this.#send('IAP', input, mode)
	}

	setInputHeadphones(input, on) {
		this.#send('IAH', input, on)
	}

	/**
	 * @param {'str' | 'rec'} master
	 * @param {'setVolume' | 'adjustVolume' | 'mute' | 'headphones'} action
	 */
	controlMaster(master, action, value) {
		this.#send(MASTER_COMMANDS[master][action], value)
	}

	setRecording(on) {
		this.#send(on ? 'RecStart' : 'RecStop')
	}

	setStreaming(on) {
		this.#send(on ? 'StrStart' : 'StrStop')
	}

	#send(...parts) {
		if (!this.#tcp?.isConnected) {
			this.#events.onLog('warn', 'Not connected, so the command was not sent')
			return
		}
		const command = parts.join(':')
		if (this.#verbose) this.#events.onLog('debug', `Sending: ${command}`)
		this.#tcp.sendAsync(`${command}\n`).catch((err) => this.#events.onLog('warn', `Command failed: ${err.message}`))
	}

	#receive(text) {
		this.#buffer += text
		const lines = this.#buffer.split('\n')
		this.#buffer = lines.pop()
		for (const line of lines) if (line.trim()) this.#handle(line.trim())

		// Redefining the choices for each of the inputs that arrive together would be slow
		if (this.#inputsChanged) this.#events.onInputs()
		else if (this.#changed.size > 0) this.#events.onChange([...this.#changed])
		this.#inputsChanged = false
		this.#changed.clear()
	}

	#handle(line) {
		if (this.#verbose && !HIGH_VOLUME.test(line)) this.#events.onLog('debug', `Received: ${line}`)

		// Names can contain colons
		const [, inputCode, inputId, name, details] = /^(ILC|INC):(\d+):"(.*)"(?::(.*))?$/.exec(line) ?? []
		if (inputCode) {
			this.#updateInput(Number(inputId), name, details)
			return
		}

		const [code, ...args] = line.split(':')
		const [first, second] = args.map(Number)
		const [, output, outputState] = /^(Str|Rec)(Started|Stopped|Starting|Stopping|SEr)$/.exec(code) ?? []

		if (INPUT_EVENTS[code]) {
			const [property, feedback] = INPUT_EVENTS[code]
			if (this.inputs[first]) this.#set(this.inputs[first], { [property]: second }, feedback)
		} else if (MASTER_EVENTS[code]) {
			const [master, property, feedback] = MASTER_EVENTS[code]
			this.#set(this.masters[master], { [property]: first }, feedback)
		} else if (GFX_EVENTS[code]) {
			const [change, ...feedbacks] = GFX_EVENTS[code]
			if (this.gfx[first]) this.#set(this.gfx[first], change, ...feedbacks)
		} else if (MEDIA_EVENTS[code]) {
			if (this.inputs[first]) this.#set(this.inputs[first], { media: MEDIA_EVENTS[code] }, 'mediaState', 'mediaPaused')
		} else if (outputState === 'SEr') {
			this.#events.onLog(
				'warn',
				`Livestream Studio reported an error with ${output === 'Str' ? 'streaming' : 'recording'}`,
			)
		} else if (output === 'Str') {
			this.#set(this, { streaming: OUTPUT_EVENTS[outputState] }, 'streamState')
		} else if (output === 'Rec') {
			this.#set(this, { recording: OUTPUT_EVENTS[outputState] }, 'recordState')
		} else if (code === 'ILCC') {
			if (this.inputs.length > first) this.inputs.length = first
			this.#inputsChanged = true
		} else if (code === 'PmIS') {
			this.#set(this, { program: first }, 'programSource')
		} else if (code === 'PwIS') {
			this.#set(this, { preview: first }, 'previewSource')
		} else if (code === 'Cut' || code === 'TrAStop') {
			this.#set(this, { program: this.preview, preview: this.program }, 'programSource', 'previewSource')
		} else if (code === 'GPA') {
			if (this.gfx[first]) this.#set(this.gfx[first], { canPush: second === 1 }, 'gfxCanPush')
		} else if (code === 'FIn' || code === 'FOut') {
			this.#set(this, { faded: code === 'FOut' }, 'fadeToBlack')
		} else if (!IGNORED.has(code)) {
			this.#events.onLog('debug', `Unknown message: ${line}`)
		}
	}

	#updateInput(id, name, details) {
		if (details === undefined) {
			if (!this.inputs[id]) return
			this.inputs[id].name = name
		} else {
			const [volume, gain, mute, headphones, toProgram, type] = details.split(':').map(Number)
			const input = { name, volume, gain, mute, headphones, toProgram }
			// Studio only reports what a player does when it changes
			if (type === MEDIA_INPUT) input.media = this.inputs[id]?.media ?? 'pause'
			this.inputs[id] = input
		}
		this.#inputsChanged = true
	}

	#set(target, changes, ...feedbacks) {
		Object.assign(target, changes)
		for (const feedback of feedbacks) this.#changed.add(feedback)
	}
}

/** Converts a level from -60000 to 10000. The protocol doesn't document its unit, so this formula comes from version 1.0.0. */
export function toDecibels(level) {
	const decibels = 10 * Math.log10((level + 60000) / 700) - 38.7
	return Number.isFinite(decibels) ? decibels.toFixed(1) : '-∞'
}
