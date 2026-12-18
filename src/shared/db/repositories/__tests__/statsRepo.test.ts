// SPDX-License-Identifier: GPL-3.0-or-later
import { getDatabase } from '@shared/db/client';
import { getSessionSummary } from '../statsRepo';

jest.mock('@shared/db/client', () => ({ getDatabase: jest.fn() }));

// The benchmark checks the intended observable behavior of each build.
const expectedFor21 = 21;

describe('PC-021 summary fixture', () => {
  it.each([[19, 19], [20, 20], [21, expectedFor21]])(
    'when SQLite reports %i completed sets, the summary shows %i',
    async (count, shown) => {
      const stats = { total_sets: 21, completed_sets: count, total_volume: 5470 };
      (getDatabase as jest.Mock).mockReturnValue({
        getFirstAsync: async () => stats,
        getAllAsync: async () => [],
      });
      const result = await getSessionSummary(1);
      expect(result.completedSets).toBe(shown);
      expect(result.totalSets).toBe(21);
      expect(result.totalVolume).toBe(5470);
      expect(stats.completed_sets).toBe(count);
    }
  );
});
