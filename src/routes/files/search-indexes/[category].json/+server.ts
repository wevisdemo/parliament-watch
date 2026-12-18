import { SEARCH_INDEX_CACHE_CONTROL } from '$lib/cache-control';
import { graphql } from '$lib/politigraph/client';
import { queryAllPeople } from '$lib/politigraph/people';
import { SearchIndexCategory, type SearchIndexes } from '$models/search';
import { error } from '@sveltejs/kit';

export async function GET({ params }) {
	switch (params.category) {
		case SearchIndexCategory.Politicians: {
			const people = await queryAllPeople('SearchIndexPoliticians', {
				id: true,
				name: true,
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
					label: true,
					post: {
						organization: {
							classification: true,
							name: true,
							abbreviation: true,
							term: true
						}
					}
				}
			});

			const indexes: SearchIndexes['politicians'] = people
				.map(({ id, name, memberships }) => ({
					id,
					name,
					description: memberships
						.flatMap(({ post, label }) =>
							post?.organization ? [{ org: post.organization, label }] : []
						)
						.sort((a, z) => a.org.classification.localeCompare(z.org.classification))
						.map(({ org, label }) =>
							org.classification === 'POLITICAL_PARTY'
								? `พรรค${org.name}`
								: [org.abbreviation, label, org.term && `ชุดที่ ${org.term}`]
										.filter((value) => value)
										.join(' ')
						)
						.join(' | ')
				}))
				.sort((a, z) => a.id.localeCompare(z.id));

			return createJSONFileResponse(indexes);
		}

		case SearchIndexCategory.Bills: {
			const { bills } = await graphql.query({
				__name: 'SearchIndexBills',
				bills: {
					__args: {
						sort: [{ title: 'ASC' }]
					},
					id: true,
					title: true,
					nickname: true,
					status: true
				}
			});

			const indexes: SearchIndexes['bills'] = bills.map(({ id, title, nickname, status }) => ({
				id,
				name: nickname || title,
				status
			}));

			return createJSONFileResponse(indexes);
		}

		case SearchIndexCategory.BillProposers: {
			const people = await queryAllPeople(
				'SearchIndexBillProposers',
				{
					name: true,
					created_motionsConnection: {
						totalCount: true
					}
				},
				{
					where: {
						created_motions: {
							some: { NOT: { id: { eq: null } } }
						}
					}
				}
			);

			const indexes: SearchIndexes['billProposers'] = people.map(
				({ name, created_motionsConnection }) => ({
					name,
					proposedBillsCount: created_motionsConnection.totalCount
				})
			);

			return createJSONFileResponse(indexes);
		}

		case SearchIndexCategory.Votings: {
			const { voteEvents } = await graphql.query({
				__name: 'SearchIndexVotings',
				voteEvents: {
					__args: {
						sort: [{ start_date: 'ASC' }]
					},
					id: true,
					title: true,
					nickname: true,
					result: true
				}
			});

			const indexes: SearchIndexes['votings'] = voteEvents.map(
				({ id, title, nickname, result }) => ({
					id,
					name: nickname || title,
					result: result ? result : undefined
				})
			);

			return createJSONFileResponse(indexes);
		}

		default:
			error(404);
	}
}

const createJSONFileResponse = (indexes: SearchIndexes[SearchIndexCategory]) =>
	new Response(JSON.stringify(indexes), {
		headers: {
			'Content-Type': 'application/json',
			'Cache-Control': SEARCH_INDEX_CACHE_CONTROL
		}
	});
