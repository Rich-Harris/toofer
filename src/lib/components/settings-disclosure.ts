import { collapsible } from '@ui-sdk/core/collapsible';
import { createParts } from '@ui-sdk/svelte/primitive';

/**
 * A collapsible whose root renders no element of its own, so the settings trigger
 * (in the sticky header) and the settings panel (below it) can share one instance
 * without a wrapper element getting in the way of the header's layout.
 */
const {
	Root: SettingsDisclosure,
	Trigger: SettingsTrigger,
	Panel: SettingsDisclosurePanel
} = createParts(collapsible, {
	trigger: 'button',
	panel: 'div'
});

export { SettingsDisclosure, SettingsTrigger, SettingsDisclosurePanel };
