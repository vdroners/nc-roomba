'use strict'

/**
 * Bounded LAN rediscovery for a robot whose saved IP stopped answering.
 *
 * The MQTT client keeps retrying the address it was given. When DHCP moves the
 * robot, those retries never succeed. After a sustained disconnect this helper
 * runs the existing discovery scan and accepts a new address only when exactly
 * one discovered address carries the configured robot identifier.
 *
 * Logs never include the identifier or a discovery hostname (hostnames embed it).
 */

const fs = require('node:fs')
const path = require('node:path')

const DEFAULT_DISCONNECTED_MS = 60_000
const DEFAULT_FAIL_THRESHOLD = 3
const DEFAULT_COOLDOWN_MS = 180_000
const DEFAULT_TICK_MS = 15_000

function normalizeId(value) {
	return String(value || '').trim().toUpperCase()
}

function isIpv4(value) {
	const parts = String(value || '').split('.')
	if (parts.length !== 4) return false
	return parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
}

/**
 * @param {Array<{ip?: string, blid?: string}>} candidates
 * @param {string} blid configured identifier
 * @returns {{ status: 'match'|'none'|'ambiguous'|'no-id', ip: string|null, matches: number }}
 */
function matchConfiguredRobot(candidates, blid) {
	const want = normalizeId(blid)
	if (!want) {
		return { status: 'no-id', ip: null, matches: 0 }
	}
	const ips = new Set()
	for (const candidate of candidates || []) {
		if (!candidate || !isIpv4(candidate.ip)) continue
		if (normalizeId(candidate.blid) !== want) continue
		ips.add(String(candidate.ip))
	}
	if (ips.size === 1) {
		return { status: 'match', ip: [...ips][0], matches: 1 }
	}
	if (ips.size === 0) {
		return { status: 'none', ip: null, matches: 0 }
	}
	return { status: 'ambiguous', ip: null, matches: ips.size }
}

function rediscoveryStatePath(env = process.env) {
	if (env.ROOMBA_REDISCOVERY_STATE) return env.ROOMBA_REDISCOVERY_STATE
	const missionLog = env.ROOMBA_MISSION_LOG || '/data/missions.json'
	return path.join(path.dirname(missionLog), 'rediscovered-robot-ip.json')
}

/**
 * Use a previously rediscovered IP only when the configured ROBOT_IP is the
 * same one that was in force when the rediscovery was saved. An intentional
 * .env change therefore wins.
 *
 * @returns {string|null}
 */
function loadPersistedRobotIp(filePath, configuredIp) {
	try {
		const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'))
		if (!raw || !isIpv4(raw.ip) || !isIpv4(raw.configured_ip)) return null
		if (String(raw.configured_ip) !== String(configuredIp || '')) return null
		if (String(raw.ip) === String(configuredIp || '')) return null
		return String(raw.ip)
	} catch {
		return null
	}
}

function savePersistedRobotIp(filePath, { ip, configuredIp, updatedAt }) {
	if (!filePath || !isIpv4(ip) || !configuredIp) return false
	try {
		fs.mkdirSync(path.dirname(filePath), { recursive: true })
		const tmp = `${filePath}.tmp`
		fs.writeFileSync(tmp, JSON.stringify({
			ip,
			configured_ip: configuredIp,
			updated_at: updatedAt || new Date().toISOString(),
		}) + '\n')
		fs.renameSync(tmp, filePath)
		return true
	} catch {
		return false
	}
}

class RediscoveryController {
	/**
	 * @param {object} opts
	 * @param {() => number} [opts.now]
	 * @param {() => Promise<{candidates?: object[]}>} opts.discover
	 * @param {() => {connected: boolean, ip: string, blid: string, mock: boolean, configured: boolean}} opts.snapshot
	 * @param {(ip: string) => void} opts.applyIp
	 * @param {(message: string) => void} [opts.log]
	 * @param {number} [opts.disconnectedMs]
	 * @param {number} [opts.failThreshold]
	 * @param {number} [opts.cooldownMs]
	 */
	constructor(opts) {
		this.now = opts.now || (() => Date.now())
		this.discover = opts.discover
		this.snapshot = opts.snapshot
		this.applyIp = opts.applyIp
		this.log = opts.log || (() => {})
		this.disconnectedMs = Number(opts.disconnectedMs || DEFAULT_DISCONNECTED_MS)
		this.failThreshold = Number(opts.failThreshold || DEFAULT_FAIL_THRESHOLD)
		this.cooldownMs = Number(opts.cooldownMs || DEFAULT_COOLDOWN_MS)
		this.disconnectedSince = null
		this.failures = 0
		this.lastDiscoveryAt = null
		this.inFlight = false
		this.timer = null
	}

	noteConnected() {
		this.disconnectedSince = null
		this.failures = 0
	}

	noteFailure() {
		const snap = this.snapshot()
		if (snap.connected) return
		if (this.disconnectedSince == null) this.disconnectedSince = this.now()
		this.failures += 1
	}

	noteDisconnected() {
		if (this.disconnectedSince == null) this.disconnectedSince = this.now()
	}

	shouldDiscover() {
		const snap = this.snapshot()
		if (snap.mock || !snap.configured || snap.connected) {
			if (snap.connected) this.noteConnected()
			return false
		}
		if (this.inFlight) return false
		this.noteDisconnected()
		const now = this.now()
		const sustained = this.disconnectedSince != null && (now - this.disconnectedSince) >= this.disconnectedMs
		const failedEnough = this.failures >= this.failThreshold
		if (!sustained && !failedEnough) return false
		if (this.lastDiscoveryAt != null && (now - this.lastDiscoveryAt) < this.cooldownMs) return false
		return true
	}

	async tick() {
		if (!this.shouldDiscover()) return { ran: false }
		this.inFlight = true
		this.lastDiscoveryAt = this.now()
		try {
			const result = await this.discover()
			const snap = this.snapshot()
			if (snap.connected) {
				this.noteConnected()
				this.log('rediscovery: robot reconnected before the scan finished; leaving robot_ip unchanged')
				return { ran: true, action: 'reconnected' }
			}
			const candidates = (result && (result.candidates || result.robots)) || []
			const matched = matchConfiguredRobot(candidates, snap.blid)
			if (matched.status === 'no-id') {
				this.log('rediscovery: no configured robot identifier; not switching')
				return { ran: true, action: 'no-id' }
			}
			if (matched.status === 'none') {
				this.log(`rediscovery: no discovered robot matched the configured identifier (${candidates.length} candidate${candidates.length === 1 ? '' : 's'}); keeping ${snap.ip || 'unset'}`)
				return { ran: true, action: 'none' }
			}
			if (matched.status === 'ambiguous') {
				this.log(`rediscovery: configured identifier matched ${matched.matches} addresses; leaving robot_ip unchanged`)
				return { ran: true, action: 'ambiguous' }
			}
			if (matched.ip === snap.ip) {
				this.log(`rediscovery: configured robot is still at ${snap.ip}; leaving connection retries alone`)
				return { ran: true, action: 'same-ip', ip: matched.ip }
			}
			const previous = snap.ip || 'unset'
			this.applyIp(matched.ip)
			this.log(`rediscovery: robot_ip ${previous} -> ${matched.ip}`)
			return { ran: true, action: 'switched', from: previous, ip: matched.ip }
		} catch (err) {
			const message = err && err.message ? err.message : String(err)
			this.log(`rediscovery: scan failed (${message})`)
			return { ran: true, action: 'error' }
		} finally {
			this.inFlight = false
		}
	}

	start(intervalMs = DEFAULT_TICK_MS) {
		if (this.timer) return
		this.timer = setInterval(() => {
			this.tick().catch((err) => {
				this.log(`rediscovery: tick failed (${err && err.message ? err.message : err})`)
			})
		}, intervalMs)
		if (typeof this.timer.unref === 'function') this.timer.unref()
	}

	stop() {
		if (!this.timer) return
		clearInterval(this.timer)
		this.timer = null
	}
}

module.exports = {
	DEFAULT_COOLDOWN_MS,
	DEFAULT_DISCONNECTED_MS,
	DEFAULT_FAIL_THRESHOLD,
	RediscoveryController,
	loadPersistedRobotIp,
	matchConfiguredRobot,
	rediscoveryStatePath,
	savePersistedRobotIp,
}
