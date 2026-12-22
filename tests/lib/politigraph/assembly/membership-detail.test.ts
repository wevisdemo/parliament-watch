import { getMembershipDetail } from '$lib/politigraph/assembly/membership-detail';
import { describe, expect, it } from 'vitest';

const none = { list_number: null, province: null, district_number: null, label: null };

describe('getMembershipDetail', () => {
	it('should return party-list for a list MP', () => {
		expect(getMembershipDetail({ ...none, list_number: 3 })).toBe('บัญชีรายชื่อ');
	});

	it('should return province and district for a constituency MP', () => {
		expect(getMembershipDetail({ ...none, province: 'กรุงเทพมหานคร', district_number: 8 })).toBe(
			'กรุงเทพมหานคร เขต 8'
		);
	});

	it('should fall back to the label for a senator', () => {
		expect(getMembershipDetail({ ...none, label: 'เลือกโดย คสช.' })).toBe('เลือกโดย คสช.');
	});

	it('should return undefined when nothing is known', () => {
		expect(getMembershipDetail(none)).toBeUndefined();
	});
});
