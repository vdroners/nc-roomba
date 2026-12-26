'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { test } = require('node:test')

const {
	RediscoveryController,
	loadPersistedRobotIp,
	matchConfiguredRobot,
	savePersistedRobotIp,
} = require('../lib/rediscovery')
const { RobotManager } = require('../lib/robotManager')

function harness(overrides = {}) {
	let now = 1_000_000
	const state = {
		connected: true,
		ip: '10.0.0.242',
		blid: 'CONFIGURED-ID',
		mock: false,
		configured: true,
	}
	const calls = { discover: 0, applied: [] }
	const logs = []
	const controller = new RediscoveryController({
		now: () => now,
		discover: async () => {
			calls.discover += 1
			if (overrides.discover) return overrides.discover(calls.discover)
			return { candidates: [{ ip: '10.0.0.243', blid: 'CONFIGURED-ID' }] }
		},
		snapshot: () => ({ ...state }),
		applyIp: (ip) => {
			calls.applied.push(ip)
			state.ip = ip
		},
		log: (message) => logs.push(message),
		disconnectedMs: 60_000,
		failThreshold: 3,
		cooldownMs: 180_000,
	})
	return {
		controller,
		state,
		calls,
		logs,
		advance(ms) { now += ms },
	}
}

test('connected robot does not run discovery', async () => {
	const h = harness()
	h.advance(10 * 60_000)
	const result = await h.controller.tick()
	assert.equal(result.ran, false)
	assert.equal(h.calls.discover, 0)
	assert.deepEqual(h.calls.applied, [])
})

test('sustained disconnect discovers, matches the configured identifier, and switches IP', async () => {
	const h = harness()
	h.state.connected = false
	await h.controller.tick()
	assert.equal(h.calls.discover, 0, 'does not discover before the disconnect threshold')
	h.advance(60_000)
	const result = await h.controller.tick()
	assert.equal(result.action, 'switched')
	assert.equal(h.calls.discover, 1)
	assert.deepEqual(h.calls.applied, ['10.0.0.243'])
	assert.equal(h.state.ip, '10.0.0.243')
	assert.match(h.logs.join('\n'), /10\.0\.0\.242 -> 10\.0\.0\.243/)
	assert.doesNotMatch(h.logs.join('\n'), /CONFIGURED-ID/)
})

test('three consecutive failures discover before 60 seconds', async () => {
	const h = harness()
	h.state.connected = false
	h.controller.noteFailure()
	h.controller.noteFailure()
	await h.controller.tick()
	assert.equal(h.calls.discover, 0)
	h.controller.noteFailure()
	const result = await h.controller.tick()
	assert.equal(result.action, 'switched')
	assert.equal(h.calls.discover, 1)
})

test('discovery cooldown prevents repeated scans', async () => {
	const h = harness({
		discover: async () => ({ candidates: [{ ip: '10.0.0.9', blid: 'SOMEONE-ELSE' }] }),
	})
	h.state.connected = false
	h.advance(0)
	await h.controller.tick()
	h.advance(60_000)
	const first = await h.controller.tick()
	assert.equal(first.action, 'none')
	assert.equal(h.calls.discover, 1)
	h.advance(60_000)
	const second = await h.controller.tick()
	assert.equal(second.ran, false)
	assert.equal(h.calls.discover, 1)
	h.advance(120_000)
	const third = await h.controller.tick()
	assert.equal(third.ran, true)
	assert.equal(h.calls.discover, 2)
	assert.deepEqual(h.calls.applied, [])
})

test('a different identifier is ignored and the current IP stays', async () => {
	const h = harness({
		discover: async () => ({
			candidates: [
				{ ip: '10.0.0.243', blid: 'OTHER-ROBOT' },
				{ ip: '10.0.0.244', blid: '' },
			],
		}),
	})
	h.state.connected = false
	await h.controller.tick()
	h.advance(60_000)
	const result = await h.controller.tick()
	assert.equal(result.action, 'none')
	assert.equal(h.state.ip, '10.0.0.242')
	assert.deepEqual(h.calls.applied, [])
	assert.doesNotMatch(h.logs.join('\n'), /OTHER-ROBOT|CONFIGURED-ID/)
})

test('the same identifier at two addresses is not chosen blindly', async () => {
	const matched = matchConfiguredRobot([
		{ ip: '10.0.0.243', blid: 'abc' },
		{ ip: '10.0.0.244', blid: 'ABC' },
	], 'ABC')
	assert.equal(matched.status, 'ambiguous')
	assert.equal(matched.ip, null)
})

test('persisted IP is reused only while configured ROBOT_IP is unchanged', () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'roomba-rediscovery-'))
	const file = path.join(dir, 'rediscovered-robot-ip.json')
	assert.equal(savePersistedRobotIp(file, {
		ip: '10.0.0.243',
		configuredIp: '10.0.0.242',
		updatedAt: '2026-12-25T00:00:00.000Z',
	}), true)
	assert.equal(loadPersistedRobotIp(file, '10.0.0.242'), '10.0.0.243')
	assert.equal(loadPersistedRobotIp(file, '10.0.0.250'), null)

	const manager = new RobotManager({
		ROOMBA_MOCK: '0',
		BLID: 'CONFIGURED-ID',
		PASSWORD: 'unused',
		ROBOT_IP: '10.0.0.242',
		ROOMBA_REDISCOVERY_STATE: file,
		ROOMBA_MISSION_LOG: path.join(dir, 'missions.json'),
	})
	assert.equal(manager.health().robot_ip, '10.0.0.243')
	assert.equal(manager.health().rediscovered, true)
	fs.rmSync(dir, { recursive: true, force: true })
})
