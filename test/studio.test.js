import assert from 'node:assert/strict'
import { once } from 'node:events'
import net from 'node:net'
import { test } from 'node:test'
import { Studio, toDecibels } from '../src/studio.js'
import { UpgradeScripts } from '../src/upgrades.js'

test('reads inputs in split packets, with colons in names, and defines them once per packet', async (t) => {
	const server = net.createServer((socket) => {
		socket.on('error', () => {})
		socket.write('ILCC:2\nILC:0:"Cam: left":-3000:0:1:0:2:1\r\nILC:1:"Cl')
		setTimeout(() => socket.write('ip":0:100:0:0:0:3\nPmIS:1\nPwIS:0\nMFP:1\nCut\nAMC:9:1\nFOut\n'), 20)
	})
	server.listen(0, '127.0.0.1')
	await once(server, 'listening')

	let definitions = 0
	const done = Promise.withResolvers()
	const studio = new Studio(
		{ host: '127.0.0.1', port: server.address().port, verbose: false },
		{
			onStatus: () => {},
			onLog: () => {},
			onInputs: () => {
				definitions++
				if (studio.faded) done.resolve()
			},
			onChange: () => {},
		},
	)
	t.after(() => {
		studio.destroy()
		server.close()
	})
	await done.promise
	assert.equal(definitions, 2)
	assert.deepEqual(studio.inputs, [
		{ name: 'Cam: left', volume: -3000, gain: 0, mute: 1, headphones: 0, toProgram: 2 },
		{ name: 'Clip', volume: 0, gain: 100, mute: 0, headphones: 0, toProgram: 0, media: 'playFull' },
	])
	assert.deepEqual([studio.program, studio.preview], [0, 1])
})

test('decibels', () => {
	assert.deepEqual([10000, 0, -60000].map(toDecibels), ['-18.7', '-19.4', '-∞'])
})

test('the upgrade numbers inputs from 1 and repairs values of old ready-made buttons', () => {
	const item = (key, id, options) => ({
		id: 'a',
		controlId: 'c',
		[key]: id,
		options: Object.fromEntries(Object.entries(options).map(([k, value]) => [k, { isExpression: false, value }])),
	})
	const { updatedActions, updatedFeedbacks } = UpgradeScripts[0](
		{ currentConfig: {} },
		{
			config: null,
			actions: [
				item('actionId', 'inputAudioMute', { input: [0], muteAction: 1 }),
				item('actionId', 'inputAudioHeadphones', { input: '2', audioHeadphoneAction: 2 }),
				item('actionId', 'inputAudioOnPgm', { input: 3, audioOnPgmAction: 'always' }),
				item('actionId', 'transitionCut', {}),
			],
			feedbacks: [item('feedbackId', 'gfxPushed', { gfx: [2] })],
		},
	)
	const values = ({ options }) => Object.values(options).map(({ value }) => value)
	assert.deepEqual(updatedActions.map(values), [
		[1, 'on'],
		[3, 0],
		[4, 1],
	])
	assert.deepEqual(updatedFeedbacks.map(values), [[3]])
})
