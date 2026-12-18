import { HighlightedReason, type StatCardProps } from '$components/Index/StatCard.svelte';
import { getLatestTerm } from '$lib/politigraph/assembly/term';
import {
	getBillCategoryOptions,
	getRepresentativeTermOptions
} from '$lib/politigraph/bill/overview';
import { graphql } from '$lib/politigraph/client';

const CHUAN_ID = '891ea463-c463-4f76-840d-e7d24a97d70c';
const BANYAT_ID = 'e26bbc32-f2d5-41f1-8006-2ea439576771';

enum PoliticialPosition {
	MP = 'สส.',
	Senate = 'สว.',
	Cabinet = 'รัฐมนตรี'
}

interface LongestServedInPoliticalPositionsPolitician extends StatCardProps {
	position: PoliticialPosition;
	year: number;
}

interface MostFrequentlyServedAsMinisterPolitician extends StatCardProps {
	cabinetTerms: number[];
}

function buildAssemblyLabel(
	title: string,
	shortTitle: string | undefined,
	term: number | null | undefined
) {
	const displayTitle = shortTitle ? `${title} (${shortTitle})` : title;

	return term ? `${displayTitle} ชุดที่ ${term} (ชุดล่าสุด)` : `${displayTitle} ชุดล่าสุด`;
}

export async function load() {
	const [latestRepresentativeTerm, latestSenateTerm, latestCabinetTerm] = await Promise.all([
		getLatestTerm('HOUSE_OF_REPRESENTATIVE'),
		getLatestTerm('HOUSE_OF_SENATE'),
		getLatestTerm('CABINET')
	]);

	const highlightPoliticians = (
		await graphql.query({
			__name: 'HomeHighlightPoliticians',
			people: {
				__args: {
					where: {
						id: { in: [CHUAN_ID, BANYAT_ID] }
					}
				},
				id: true,
				name: true,
				image: true,
				memberships: {
					__args: {
						where: {
							is_current: { eq: true },
							post: {
								organization: {
									classification: {
										in: ['CABINET', 'HOUSE_OF_REPRESENTATIVE', 'HOUSE_OF_SENATE', 'POLITICAL_PARTY']
									}
								}
							}
						}
					},
					post: {
						label: true,
						role: true,
						organization: {
							classification: true,
							name: true,
							image: true
						}
					}
				}
			}
		})
	).people.map(({ image, memberships, ...rest }) => {
		const assembly = memberships.find(
			(m) => m.post?.organization?.classification !== 'POLITICAL_PARTY'
		);
		const party = memberships.find(
			(m) => m.post?.organization?.classification === 'POLITICAL_PARTY'
		);

		return {
			...rest,
			avatar: image ?? '',
			label: assembly?.post?.label ?? '',
			partyImage: party?.post?.organization?.name ?? '',
			partyLogo: party?.post?.organization?.image ?? '',
			partyName: party?.post?.organization?.name ?? ''
		};
	});

	const chuanLeekpai = highlightPoliticians.find((p) => p.id === CHUAN_ID);
	const banyatBantadtan = highlightPoliticians.find((p) => p.id === BANYAT_ID);

	const highlightedPoliticians: StatCardProps[] = [
		chuanLeekpai &&
			({
				reason: HighlightedReason.LongestServedInPoliticalPositions,
				value: 54,
				...chuanLeekpai,
				position: PoliticialPosition.MP,
				year: 2512
			} as LongestServedInPoliticalPositionsPolitician),
		banyatBantadtan && {
			reason: HighlightedReason.MostFrequentlyElectedInConstituency,
			value: 12,
			...banyatBantadtan
		},
		chuanLeekpai &&
			({
				reason: HighlightedReason.MostFrequentlyServedAsMinister,
				value: 5,
				...chuanLeekpai,
				cabinetTerms: [38, 42, 43, 45, 53]
			} as MostFrequentlyServedAsMinisterPolitician),
		chuanLeekpai && {
			reason: HighlightedReason.MostDiverseServedAsMinister,
			value: 6,
			...chuanLeekpai
		}
	].filter((card) => card !== undefined);

	const [billCategories, mpTermChoices] = await Promise.all([
		getBillCategoryOptions(),
		getRepresentativeTermOptions()
	]);
	const latestAssemblyLabels = {
		representative: buildAssemblyLabel(
			'สมาชิกสภาผู้แทนราษฎร',
			'สส.',
			latestRepresentativeTerm?.term
		),
		senate: buildAssemblyLabel('สมาชิกวุฒิสภา', 'สว.', latestSenateTerm?.term),
		cabinet: buildAssemblyLabel('คณะรัฐมนตรี', 'ครม.', latestCabinetTerm?.term),
		representativeVotes: `ดูการลงมติของ ${buildAssemblyLabel(
			'สมาชิกสภาผู้แทนราษฎร',
			'สส.',
			latestRepresentativeTerm?.term
		)}`,
		senateVotes: `ดูการลงมติของ ${buildAssemblyLabel(
			'สมาชิกวุฒิสภา',
			'สว.',
			latestSenateTerm?.term
		)}`
	};

	return {
		highlightedPoliticians,
		billCategories,
		mpTermChoices,
		latestAssemblyLabels
	};
}
