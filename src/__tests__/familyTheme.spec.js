/**
 * NC family look: the app accent is the colour-tile colour, and the banner
 * tokens copied from NC-GCS carry both a dark and a light value.
 *
 * These read the SCSS sources directly: the built CSS is gitignored, and the
 * values are the contract, not any one build of them.
 */
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { describe, expect, it } from 'vitest'

const css = (name) => readFileSync(resolve(__dirname, '../../css', name), 'utf8')
const style = css('style.scss')
const tokens = css('nc-family-tokens.scss')

/** @returns {string} the body of the first `{ ... }` block after `marker` */
function blockAfter(source, marker) {
	const start = source.indexOf(marker)
	expect(start).toBeGreaterThan(-1)
	const open = source.indexOf('{', start)
	let depth = 0
	for (let i = open; i < source.length; i++) {
		if (source[i] === '{') depth++
		if (source[i] === '}' && --depth === 0) {
			return source.slice(open + 1, i)
		}
	}
	throw new Error(`unclosed block after ${marker}`)
}

describe('app accent', () => {
	const roots = blockAfter(style, '#nc-roomba-root,\n#nc-roomba-admin {')

	it('is the colour tile emerald #34d399, no longer brass', () => {
		expect(roots).toMatch(/--nc-app-accent:\s*#34d399;/)
		expect(roots).toMatch(/--nc-app-accent-soft:\s*rgba\(52, 211, 153, 0\.18\);/)
		expect(roots).not.toMatch(/--nc-app-accent:\s*#c4a574/)
	})

	it('leaves the brass status colours where they were', () => {
		expect(roots).toMatch(/--nc-roomba-brass:\s*#c4a574;/)
		expect(roots).toMatch(/--nc-roomba-brass-soft:\s*rgba\(196, 165, 116, 0\.18\);/)
		// The "ok" chip and the badges keep the brass wash.
		expect(style).toMatch(/&\.ok \{\n\t\tbackground: var\(--nc-roomba-brass-soft\);/)
		expect(style).toMatch(/&\.is-ok \{ background: var\(--nc-roomba-brass-soft\);/)
	})

	it('is used for identity only: the banner, the active tab and the focus ring', () => {
		const uses = style.split('\n').filter((line) => /var\(--nc-app-accent(-soft|-line)?\)/.test(line) && !/^\s*--/.test(line))
		expect(uses).toHaveLength(4)
		const nav = blockAfter(style, '.nc-roomba-nav {')
		expect(nav).toContain('background: var(--nc-app-accent-soft);')
		expect(nav).toContain('border-color: var(--nc-app-accent-line);')
		expect(style).toMatch(/outline: 2px solid var\(--nc-app-accent-line\);/)
		expect(blockAfter(style, '.nc-roomba-banner {')).toContain('var(--nc-app-accent) 22%')
	})
})

describe('NC family tokens', () => {
	it('is imported by style.scss', () => {
		expect(style).toMatch(/@use 'nc-family-tokens';/)
	})

	it('carries the NC-GCS dark and light values under the same names', () => {
		const dark = blockAfter(tokens, '@mixin nc-family-dark')
		const light = blockAfter(tokens, '@mixin nc-family-light')
		expect(dark).toMatch(/--nc-gcs-bg-surface:\s*#161b22;/)
		expect(dark).toMatch(/--nc-gcs-text-primary:\s*#e6edf3;/)
		expect(light).toMatch(/--nc-gcs-bg-surface:\s*#f5f5f5;/)
		expect(light).toMatch(/--nc-gcs-text-primary:\s*#1a1a2e;/)
		expect(tokens).toMatch(/--nc-gcs-app-shell-banner-height:\s*56px;/)
		expect(tokens).toMatch(/@media \(prefers-color-scheme: light\)/)
		expect(tokens).toContain('[data-theme-light]')
		expect(tokens).toContain('body.theme--light')
	})

	it('never sets a token on bare :root (the sheet also loads on the admin page)', () => {
		const code = tokens.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
		expect(code).not.toMatch(/:root/)
	})

	it('is all the banner uses, besides the app accent', () => {
		const banner = blockAfter(style, '.nc-roomba-banner {')
		const vars = [...banner.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1])
		expect(vars.length).toBeGreaterThan(0)
		for (const name of vars) {
			if (name !== '--nc-app-accent') {
				expect(tokens).toContain(`${name}:`)
			}
		}
	})
})
