const { defineConfig } = require('vitest/config')
const path = require('path')

/**
 * Tests only: a minimal Vue 2 single-file-component loader, so a spec can
 * mount a real component. It keeps the <script> block and hands the
 * <template> to Vue's runtime compiler (hence the `vue` alias below); <style>
 * blocks are dropped. The webpack build does not use this.
 *
 * @returns {import('vite').Plugin} the transform plugin
 */
function vue2SfcForTests() {
	return {
		name: 'nc-roomba-vue2-sfc-for-tests',
		enforce: 'pre',
		transform(code, id) {
			if (!id.endsWith('.vue')) {
				return null
			}
			const { parse } = require('vue/compiler-sfc')
			const { script, template } = parse({ source: code, filename: id })
			const body = script
				? script.content.replace(/export default/, 'const __sfc__ =')
				: 'const __sfc__ = {}'
			const markup = JSON.stringify(template ? template.content : '')
			return { code: `${body}\n__sfc__.template = ${markup}\nexport default __sfc__\n`, map: null }
		},
	}
}

module.exports = defineConfig({
	plugins: [vue2SfcForTests()],
	test: {
		environment: 'happy-dom',
		include: ['src/__tests__/**/*.{spec,test}.{js,ts}'],
	},
	resolve: {
		alias: [
			{ find: '@', replacement: path.resolve(__dirname, 'src') },
			// Tests only: the compiler-included build, so the loader above can
			// pass templates as strings. Exactly `vue`, so `vue/compiler-sfc`
			// still resolves. The webpack build still ships the runtime-only
			// bundle.
			{ find: /^vue$/, replacement: path.resolve(__dirname, 'node_modules/vue/dist/vue.esm.js') },
		],
	},
})
