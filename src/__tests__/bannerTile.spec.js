import { readFileSync } from 'fs'
import { resolve } from 'path'
import { parse } from 'vue/compiler-sfc'
import { describe, expect, it } from 'vitest'

// The test setup has no Vue component mounting (no @vue/test-utils), so this
// reads the StatusStrip template and checks the colour tile markup directly.
const sfc = readFileSync(resolve(__dirname, '../components/StatusStrip.vue'), 'utf8')
const { template, script } = parse({ source: sfc })

describe('status strip colour tile', () => {
	it('starts the strip with a 36 x 36 banner-tile img', () => {
		const doc = new DOMParser().parseFromString(template.content, 'text/html')
		const strip = doc.querySelector('[data-testid="status-strip"]')
		expect(strip).not.toBeNull()

		const img = strip.firstElementChild
		expect(img.tagName).toBe('IMG')
		expect(img.getAttribute('data-testid')).toBe('banner-tile')
		expect(img.getAttribute('width')).toBe('36')
		expect(img.getAttribute('height')).toBe('36')
		expect(img.getAttribute('alt')).toBe('')
		expect(img.getAttribute(':src')).toBe('bannerTileUrl')
		expect(img.nextElementSibling.classList.contains('nc-roomba-chip--name')).toBe(true)
	})

	it('builds the tile URL with imagePath for img/banner-tile.svg', () => {
		expect(script.content).toContain("imagePath('nc_roomba', 'banner-tile.svg')")
	})
})
