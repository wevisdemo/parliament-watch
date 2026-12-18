import { CLIENT_NAME, type NamedQueryClient } from '$lib/politigraph/client';
import { createClient } from '$lib/politigraph/genql';
import { queryAllPeople } from '$lib/politigraph/people';
import { OUT_FILE, type ExternalPoliticianRanking } from '.';
import { getPoliticianWithMostViewLastMonth } from './wikipedia';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const OUT_DIR = './out';

const graphql: NamedQueryClient = createClient({
	url: process.env.POLITIGRAPH_URL || 'https://politigraph.wevis.info/graphql',
	headers: { 'apollographql-client-name': CLIENT_NAME }
});

async function writePoliticianRankingFile() {
	console.info('Fetching politicians...');

	const people = await queryAllPeople(
		'RankingJobPeople',
		{
			id: true,
			name: true
		},
		{
			client: graphql,
			where: {
				memberships: {
					some: {
						is_current: { eq: true },
						post: {
							organization: {
								classification: {
									in: ['CABINET', 'HOUSE_OF_REPRESENTATIVE', 'HOUSE_OF_SENATE']
								}
							}
						}
					}
				}
			}
		}
	);

	console.info('Fetching wikipedia views...');
	const politicianWithMostWikipediaVisit = await getPoliticianWithMostViewLastMonth(people);

	const highlightPoliticians = (
		await graphql.query({
			__name: 'RankingJobHighlightPoliticians',
			people: {
				__args: {
					where: {
						id: { eq: politicianWithMostWikipediaVisit.id }
					}
				},
				id: true,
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
						role: true,
						label: true,
						organization: {
							classification: true,
							name: true,
							image: true
						}
					}
				}
			}
		})
	).people.map(({ id, image, memberships }) => {
		const getClassification = (membership: (typeof memberships)[number]) =>
			membership.post?.organization?.classification;

		const assembly = memberships.find(
			(m) => getClassification(m) && getClassification(m) !== 'POLITICAL_PARTY'
		);
		const party = memberships.find((m) => getClassification(m) === 'POLITICAL_PARTY');

		return {
			id,
			avatar: image ?? '/images/politicians/_placeholder.webp',
			label: assembly?.post?.label ?? '',
			partyName: party?.post?.organization?.name ?? '',
			partyLogo: party?.post?.organization?.image ?? '/images/parties/_placeholder.webp'
		};
	});

	const highlightPolitician = highlightPoliticians.find(
		(p) => p.id === politicianWithMostWikipediaVisit.id
	);

	if (!highlightPolitician)
		throw new Error(
			`Politician ${politicianWithMostWikipediaVisit.id} has no profile in politigraph`
		);

	const rankingFile: ExternalPoliticianRanking = {
		politicianWithMostWikipediaVisit: {
			...politicianWithMostWikipediaVisit,
			...highlightPolitician
		},
		updatedAt: new Date()
	};

	if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR);

	writeFileSync(join(OUT_DIR, OUT_FILE), JSON.stringify(rankingFile));
}

writePoliticianRankingFile();
