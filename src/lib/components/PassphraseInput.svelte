<script lang="ts">
	import { Field, FieldLabel } from '@ui-sdk/svelte/field';
	import {
		PasswordInput,
		PasswordInputControl,
		PasswordInputToggle
	} from '@ui-sdk/svelte/password-input';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';

	let {
		value = $bindable(''),
		label,
		id,
		placeholder,
		disabled = false,
		autoComplete = 'current-password'
	}: {
		value?: string;
		/** A visible label. Without one, `placeholder` names the field */
		label?: string;
		id?: string;
		placeholder?: string;
		disabled?: boolean;
		autoComplete?: 'current-password' | 'new-password';
	} = $props();
</script>

<Field {disabled}>
	{#if label}
		<FieldLabel>{label}</FieldLabel>
	{/if}
	<PasswordInput bind:value {autoComplete}>
		<PasswordInputControl {id} {placeholder} aria-label={label ? undefined : placeholder} />
		<PasswordInputToggle aria-label="Show passphrase">
			{#snippet children(state)}
				{#if state.visible}
					<EyeOff size={20} aria-hidden="true" />
				{:else}
					<Eye size={20} aria-hidden="true" />
				{/if}
			{/snippet}
		</PasswordInputToggle>
	</PasswordInput>
</Field>
