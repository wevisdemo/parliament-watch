<script lang="ts">
	import { formatDateRange } from '$lib/date';
	import { Tag } from 'carbon-components-svelte';

	interface Props {
		start?: string | null;
		end?: string | null;
		isCurrent: boolean;
		options?: Parameters<typeof formatDateRange>[2];
	}

	const CURRENT_LABEL = 'ปัจจุบัน';

	let { start, end, isCurrent, options }: Props = $props();

	let range = $derived(formatDateRange(start, end, { ...options, isCurrent }));
</script>

({#if range?.endsWith(CURRENT_LABEL)}{range.slice(0, -CURRENT_LABEL.length)}<Tag
		type="blue"
		size="sm"
		class="mx-0.5 mt-0.5">{CURRENT_LABEL}</Tag
	>{:else}{range}{/if})
