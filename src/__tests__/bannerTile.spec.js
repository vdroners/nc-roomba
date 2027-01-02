import { readFileSync } from 'fs'
import { resolve } from 'path'
import { parse } from 'vue/compiler-sfc'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Vue from 'vue'

// `@nextcloud/vue` is a large ESM bundle with its own SCSS; these tests are
// about our markup, so the two components the shell uses are thin stubs.
vi.mock('@nextcloud/vue', () => {
	const stub = (name, tag) => ({
		name,
		inheritAttrs: false,
		props: { type: { default: '' }, heading: { default: '' } },
		template: `<${tag} v-bind="$attrs" :data-heading="heading" @click="$emit('click', $event)"><slot /></${tag}>`,
	})
	return { NcButton: stub('NcButton', 'button'), NcNoteCard: stub('NcNoteCard', 'div') }
})

// eslint-disable-next-line import/first
import AppShell from '@/components/AppShell.vue'

Vue.config.productionTip = false
Vue.config.devtools = false

const mounted = []

/**
 * Mount the real AppShell (vitest.config.cjs loads the .vue file).
 *
 * @param {object} props AppShell props
 * @param {Function} [children] (h) => VNode[] for named slots
 * @returns {HTMLElement} the shell's root element
 */
function mountShell(props, children) {
	const el = document.createElement('div')
	document.body.appendChild(el)
	const vm = new Vue({ render: (h) => h(AppShell, { props }, children ? children(h) : undefined) }).$mount(el)
	mounted.push(vm)
	return vm.$el
}

afterEach(() => {
	while (mounted.length) {
		const vm = mounted.pop()
		vm.$destroy()
		vm.$el.remove()
	}
})

const robot = (overrides = {}) => ({
	name: 'Rosie',
	battery_pct: 86,
	bin: 'ok',
	rssi: -52,
	phase: 'charge',
	cycle: 'none',
	updated_at: new Date().toISOString(),
	connection_health: { bridge_ok: true },
	...overrides,
})

describe('NC family banner (mounted AppShell)', () => {
	it('shows the 36 x 36 colour tile and the app name "NC Roomba"', () => {
		const root = mountShell({ state: robot(), connected: true })
		const banner = root.querySelector('[data-testid="app-banner"]')
		expect(banner).not.toBeNull()
		expect(banner.tagName).toBe('HEADER')

		const tile = banner.firstElementChild
		expect(tile.tagName).toBe('IMG')
		expect(tile.getAttribute('data-testid')).toBe('banner-tile')
		// imagePath() only knows the app's web root inside Nextcloud; here it
		// is just `/img/banner-tile.svg`.
		expect(tile.getAttribute('src')).toMatch(/\/img\/banner-tile\.svg$/)
		expect(tile.getAttribute('width')).toBe('36')
		expect(tile.getAttribute('height')).toBe('36')
		expect(tile.getAttribute('alt')).toBe('')

		const title = banner.querySelector('[data-testid="banner-title"]')
		expect(title.tagName).toBe('H1')
		expect(title.textContent.trim()).toBe('NC Roomba')
		// One tile on the page: it left the status strip.
		expect(root.querySelectorAll('[data-testid="banner-tile"]')).toHaveLength(1)
	})

	it('shows the robot name as the subtitle', () => {
		const root = mountShell({ state: robot({ name: 'Rosie' }), connected: true })
		expect(root.querySelector('[data-testid="banner-subtitle"]').textContent).toBe('Rosie')
	})

	it('falls back to "Roomba" before any robot has reported', () => {
		const noState = mountShell({ state: null })
		expect(noState.querySelector('[data-testid="banner-subtitle"]').textContent).toBe('Roomba')

		const noName = mountShell({ state: robot({ name: '' }) })
		expect(noName.querySelector('[data-testid="banner-subtitle"]').textContent).toBe('Roomba')
	})

	it('keeps the full status strip directly beneath the banner', () => {
		const root = mountShell({ state: robot({ name: 'Rosie' }), connected: true, stale: true })
		const banner = root.querySelector('[data-testid="app-banner"]')
		const strip = root.querySelector('[data-testid="status-strip"]')
		expect(strip).not.toBeNull()
		expect(banner.nextElementSibling).toBe(strip)
		// Live state stays spelled out in the strip, not in tooltips.
		for (const field of ['battery', 'bin', 'rssi', 'phase', 'last-seen', 'connection']) {
			expect(strip.querySelector(`[data-field="${field}"]`).textContent.trim().length).toBeGreaterThan(0)
		}
		expect(strip.querySelector('[data-field="battery"]').textContent.trim()).toBe('86%')
		expect(strip.querySelector('.nc-roomba-chip--name').textContent).toBe('Rosie')
		expect(strip.querySelector('[data-field="last-seen"]').classList.contains('warn')).toBe(true)
	})

	it('renders the actions slot only when a caller fills it', () => {
		const bare = mountShell({ state: robot() })
		expect(bare.querySelector('.nc-roomba-banner__actions')).toBeNull()

		const withAction = mountShell({ state: robot() }, (h) => [
			h('button', { slot: 'banner-actions', attrs: { 'data-testid': 'x-action' } }, 'Go'),
		])
		expect(withAction.querySelector('.nc-roomba-banner__actions [data-testid="x-action"]')).not.toBeNull()
	})
})

describe('status strip after the move', () => {
	const sfc = readFileSync(resolve(__dirname, '../components/StatusStrip.vue'), 'utf8')
	const { template, script } = parse({ source: sfc })

	it('starts with the robot name chip and carries no tile', () => {
		const doc = new DOMParser().parseFromString(template.content, 'text/html')
		const strip = doc.querySelector('[data-testid="status-strip"]')
		expect(strip).not.toBeNull()
		expect(strip.querySelector('img')).toBeNull()
		expect(strip.firstElementChild.classList.contains('nc-roomba-chip--name')).toBe(true)
		expect(script.content).not.toContain('banner-tile')
	})

	it('the shell builds the tile URL with imagePath for img/banner-tile.svg', () => {
		const shell = readFileSync(resolve(__dirname, '../components/AppShell.vue'), 'utf8')
		expect(parse({ source: shell }).script.content).toContain("imagePath('nc_roomba', 'banner-tile.svg')")
	})
})
