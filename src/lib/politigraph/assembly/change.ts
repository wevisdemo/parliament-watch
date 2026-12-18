import { noParty } from './groupby';
import type { AssemblyMember } from './member';

export interface RoleChange {
	date: Date;
	type: 'in' | 'out';
	politician: Pick<AssemblyMember, 'id' | 'name' | 'image'> & {
		partyLogo: string | null;
	};
	role: string;
}

export function getRoleChanges(
	assemblyId: string,
	members: AssemblyMember[],
	maxChanges?: number
): RoleChange[] {
	return members
		.flatMap((member) =>
			member.memberships
				.filter((membership) => membership.post?.organization?.id === assemblyId)
				.flatMap((membership) => {
					const logoDate = membership.start_date ?? membership.end_date;
					const politician = {
						image: member.image,
						name: member.name,
						id: member.id,
						partyLogo: logoDate ? getPartyLogoAtDate(member.memberships, logoDate) : noParty.image
					};
					const role = membership.post?.role ?? '';

					return [
						...(membership.start_date
							? [
									{
										date: new Date(membership.start_date),
										type: 'in' as const,
										role,
										politician
									}
								]
							: []),
						...(membership.end_date
							? [
									{
										date: new Date(membership.end_date),
										type: 'out' as const,
										role,
										politician
									}
								]
							: [])
					];
				})
		)
		.sort((a, b) => b.date.getTime() - a.date.getTime())
		.slice(0, maxChanges);
}

function getPartyLogoAtDate(memberships: AssemblyMember['memberships'], date: string) {
	const { image } =
		memberships
			.filter(
				({ post, start_date, end_date, is_current }) =>
					post?.organization?.classification === 'POLITICAL_PARTY' &&
					!!start_date &&
					start_date <= date &&
					(is_current || (!!end_date && date < end_date))
			)
			.toSorted((a, z) => (z.start_date ?? '').localeCompare(a.start_date ?? ''))
			.at(0)?.post?.organization ?? noParty;

	return image;
}
