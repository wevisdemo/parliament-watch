<script lang="ts">
	import { formatDateRange } from '$lib/date';
	import type { Membership, Post } from '$lib/politigraph/genql';
	import MembershipDateRange from './MembershipDateRange.svelte';

	interface Props {
		party: string;
		memberships: (Pick<Membership, 'start_date' | 'end_date' | 'is_current'> & {
			post: Pick<Post, 'role'>;
		})[];
	}

	let { party, memberships }: Props = $props();

	// NOTE: assume ว่า data sort ตาม order จากใหม่ไปเก่ามาแล้ว + มีข้อมูลอย่างน้อย 1
	let partyFrom = $derived(memberships.at(-1)?.start_date);
	let partyTo = $derived(memberships.at(0)?.end_date);
	let isCurrentParty = $derived(memberships.some((m) => m.is_current));
</script>

<li>
	<!-- TODO: add links -->
	<span class="text-black">{party}</span>
	<span class="text-gray-60">
		<MembershipDateRange
			start={partyFrom}
			end={partyTo}
			isCurrent={isCurrentParty}
			options={{ shortMonth: true, hideDay: true, shortYear: true }}
		/>
	</span>
	<span class="label-01 block">
		ตำแหน่ง :
		{#each memberships as { post, start_date, end_date, is_current }, idx (idx)}
			<span>
				{post.role}
				<span class="text-gray-60">
					({formatDateRange(start_date, end_date, {
						shortMonth: true,
						hideDay: true,
						shortYear: true,
						isCurrent: is_current
					})})
				</span>{idx !== memberships.length - 1 ? ',' : ''}
			</span>
		{/each}
	</span>
</li>
