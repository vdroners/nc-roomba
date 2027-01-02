<template>
	<div :class="['nc-roomba-app-shell', { 'is-cleaning': isCleaning }]">
		<!-- NC family banner, laid out like the NC-GCS app shell: colour tile,
		     app name, robot name, then room for actions. Live state stays in the
		     status strip directly beneath. -->
		<header class="nc-roomba-banner" data-testid="app-banner">
			<!-- Decorative (alt=""): the app name sits right next to it. -->
			<img
				class="nc-roomba-banner__tile"
				:src="bannerTileUrl"
				alt=""
				width="36"
				height="36"
				data-testid="banner-tile">
			<h1 class="nc-roomba-banner__title" data-testid="banner-title">
				NC Roomba
			</h1>
			<span class="nc-roomba-banner__subtitle" data-testid="banner-subtitle">{{ bannerRobotName }}</span>
			<span v-if="$slots['banner-actions']" class="nc-roomba-banner__actions">
				<slot name="banner-actions" />
			</span>
		</header>

		<StatusStrip
			:state="state"
			:age-s="ageS"
			:connected="connected"
			:conflict="conflict"
			:stale="stale"
			@open-drawer="$emit('open-drawer')" />

		<nav class="nc-roomba-nav" aria-label="NC Roomba sections">
			<button
				v-for="item in tabs"
				:key="item.id"
				:class="{ active: tab === item.id }"
				:aria-current="tab === item.id ? 'page' : null"
				:data-tab="item.id"
				type="button"
				@click="$emit('update:tab', item.id)">
				{{ item.label }}
			</button>
		</nav>

		<main class="nc-roomba-main">
			<!-- A failed command is sticky: the 3–6 s poll must not be able to
			     scroll it away before the operator has read it, so it clears only
			     on this dismiss (or when the next command supersedes it). -->
			<NcNoteCard
				v-if="actionError"
				type="error"
				:heading="actionErrorHeading"
				data-testid="action-error">
				<div class="nc-roomba-action-error">
					<span class="nc-roomba-action-error__text">{{ actionError }}</span>
					<NcButton
						type="tertiary"
						data-testid="action-error-dismiss"
						aria-label="Dismiss this command failure"
						@click="$emit('dismiss-action-error')">
						Dismiss
					</NcButton>
				</div>
			</NcNoteCard>

			<!-- Nextcloud cannot reach the bridge at all. Without this the app just
			     renders blank tiles -- battery, bin, Wi-Fi and phase all empty -- and
			     looks like the robot has no data rather than like the app has lost
			     its connection. That is exactly how a severed docker network went
			     unnoticed for a day: the only mention of "unreachable" lived inside
			     the health drawer, which you have to open on purpose. -->
			<NcNoteCard
				v-if="bridgeUnreachable"
				type="error"
				heading="Can't reach the robot"
				data-testid="bridge-unreachable">
				<p>
					Nextcloud can't reach the {{ robotName }} bridge, so the readings below
					are blank rather than out of date. The robot itself may be perfectly
					fine — this is the link between Nextcloud and the bridge service.
				</p>
				<p class="nc-roomba-muted">
					Usually a restarted container that lost its network attachment. Run
					<code>make bridge-up</code> in the app directory, or open Connection
					health for details.
				</p>
			</NcNoteCard>

			<NcNoteCard v-if="error" type="error" :heading="'Something went wrong'">
				{{ error }}
			</NcNoteCard>
			<slot />
		</main>

		<ConnectionHealthDrawer
			:open="drawerOpen"
			:state="state"
			:transport="transport"
			:can-admin="canAdmin"
			@close="$emit('close-drawer')"
			@retry="$emit('retry-connect')" />
	</div>
</template>

<script>
import { isBridgeUnreachable, isCleaningCycle } from '@/utils/format.js'
import { imagePath } from '@nextcloud/router'
import { NcButton, NcNoteCard } from '@nextcloud/vue'

import ConnectionHealthDrawer from './ConnectionHealthDrawer.vue'
import StatusStrip from './StatusStrip.vue'

const TABS = [
	{ id: 'dashboard', label: 'Dashboard' },
	{ id: 'location', label: 'Location' },
	{ id: 'history', label: 'History' },
	{ id: 'settings', label: 'Settings' },
]

/**
 * Shell layout from the plan: the NC family banner (tile, app name, robot
 * name), the sticky status strip, section nav, the active view in the default
 * slot, and the connection-health drawer.
 *
 * Slot `banner-actions`: optional controls at the right of the banner.
 */
export default {
	name: 'AppShell',

	components: { ConnectionHealthDrawer, NcButton, NcNoteCard, StatusStrip },

	props: {
		state: {
			type: Object,
			default: null,
		},
		ageS: {
			type: Number,
			default: 0,
		},
		connected: {
			type: Boolean,
			default: false,
		},
		conflict: {
			type: [Boolean, String],
			default: false,
		},
		stale: {
			type: Boolean,
			default: false,
		},
		drawerOpen: {
			type: Boolean,
			default: false,
		},
		tab: {
			type: String,
			default: 'dashboard',
		},
		transport: {
			type: String,
			default: 'idle',
		},
		canAdmin: {
			type: Boolean,
			default: false,
		},
		error: {
			type: String,
			default: null,
		},
		/** Sticky message from the last failed operator command. */
		actionError: {
			type: String,
			default: null,
		},
		/** Which action produced `actionError`, for the heading. */
		actionErrorFor: {
			type: String,
			default: null,
		},
	},

	data() {
		return {
			tabs: TABS,
			bannerTileUrl: imagePath('nc_roomba', 'banner-tile.svg'),
		}
	},

	computed: {
		/**
		 * True when Nextcloud cannot reach the bridge at all.
		 *
		 * Deliberately keyed off `bridge_ok` rather than off missing readings: a
		 * genuinely idle robot can legitimately report nulls for some fields, and
		 * we must not cry wolf. `bridge_ok: false` means the HTTP call to the
		 * bridge itself failed, which is never normal.
		 *
		 * @returns {boolean} whether to show the unreachable banner
		 */
		bridgeUnreachable() {
			return isBridgeUnreachable(this.state)
		},

		/**
		 * Banner subtitle: the same name the status strip's name chip shows, with
		 * the same fallback while no robot has reported yet.
		 *
		 * @returns {string} the robot's display name
		 */
		bannerRobotName() {
			return (this.state && this.state.name) || 'Roomba'
		},

		/** @returns {string} the robot's display name, for the unreachable note */
		robotName() {
			return (this.state && this.state.name) || 'robot'
		},

		actionErrorHeading() {
			return this.actionErrorFor
				? `“${this.actionErrorFor}” did not go through`
				: 'That command did not go through'
		},
		isCleaning() {
			if (!this.state) {
				return false
			}
			const phase = String(this.state.phase || '')
			const cycle = String(this.state.cycle || '')
			return phase === 'run' || isCleaningCycle(cycle)
		},
	},
}
</script>
