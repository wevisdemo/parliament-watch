import type { Membership } from '$lib/politigraph/genql';

export function getMembershipDetail({
	list_number,
	province,
	district_number,
	label
}: Pick<Membership, 'list_number' | 'province' | 'district_number' | 'label'>): string | undefined {
	if (list_number) return 'บัญชีรายชื่อ';
	if (province && district_number) return `${province} เขต ${district_number}`;
	return label ?? undefined;
}
