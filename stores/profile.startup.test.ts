import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useProfileStore } from '@/stores/profile';

describe('profile startup loading', () => {
  let timeline: { name: string; start: number; end?: number; season: number }[];
  let season: { id: number } | null;
  let error: ReturnType<typeof vi.fn>;
  let fail: string | null;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    setActivePinia(createPinia());
    timeline = [];
    season = { id: 1 };
    fail = null;
    error = vi.fn();

    const request = (name: string) => async () => {
      const entry = { name, start: Date.now(), season: season?.id ?? -1 };
      timeline.push(entry);
      await new Promise((resolve) => setTimeout(resolve, 10));
      Object.assign(entry, { end: Date.now() });
      if (fail === name) throw new Error(name);
    };

    vi.stubGlobal('useSupabaseUser', () => ({ value: { id: 'user' } }));
    vi.stubGlobal('useSupabaseClient', () => ({
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => {
              await request('profile')();
              return { data: { id: 'user', season: season?.id }, error: null };
            },
          }),
        }),
      }),
    }));
    vi.stubGlobal('useNotificationHelpers', () => ({ addError: error }));
    vi.stubGlobal('useSeasonsStore', () => ({
      get currentSeason() {
        return season;
      },
      fetchSeasons: request('seasons'),
    }));

    const stores: Record<string, string[]> = {
      useCollaboratorsStore: ['fetchCollaborators'],
      useCookiesStore: ['fetchCookies', 'fetchDefaultCookieSets'],
      useGirlsStore: ['fetchGirls'],
      useAdultsStore: ['fetchAdults'],
      useBadgesStore: ['fetchBadges'],
      useFormsStore: ['fetchForms'],
      useEventsStore: ['fetchEvents'],
      useTransactionsStore: ['fetchTransactions'],
      useAccountsStore: ['fetchPayments'],
      useBoothsStore: ['fetchBoothSales'],
      useDepositsStore: ['fetchDeposits'],
      useInventoryChecksStore: ['fetchInventoryChecks'],
      useAuditSessionsStore: [
        'fetchMostRecentAuditSession',
        'fetchMatches',
        'fetchAllAuditSessions',
      ],
    };
    for (const [store, methods] of Object.entries(stores)) {
      vi.stubGlobal(store, () =>
        Object.fromEntries(methods.map((method) => [method, request(method)])),
      );
    }
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('loads independent datasets concurrently and keeps dependent reads ordered', async () => {
    useProfileStore();
    await vi.runAllTimersAsync();
    expect(timeline).toHaveLength(18);
    const entry = (name: string) =>
      timeline.find((item) => item.name === name)!;
    expect(entry('seasons').start).toBe(entry('profile').end);
    expect(entry('fetchCookies').start).toBe(entry('seasons').end);
    expect(entry('fetchGirls').start).toBe(entry('seasons').end);
    expect(entry('fetchBoothSales').start).toBe(entry('seasons').end);
    expect(entry('fetchTransactions').start).toBe(entry('fetchGirls').end);
    expect(entry('fetchMostRecentAuditSession').start).toBe(
      entry('fetchTransactions').end,
    );
    expect(entry('fetchMatches').start).toBe(
      entry('fetchMostRecentAuditSession').end,
    );
    expect(entry('fetchAllAuditSessions').start).toBe(
      entry('fetchMatches').end,
    );
    expect(entry('fetchTransactions').end).toBe(40);
  });

  it('reloads all datasets for a newly selected season', async () => {
    const store = useProfileStore();
    await vi.runAllTimersAsync();
    timeline = [];
    season = { id: 2 };
    const reload = store.fetchProfile();
    await vi.runAllTimersAsync();
    await reload;

    expect(timeline).toHaveLength(18);
    expect(timeline.every((entry) => entry.season === 2)).toBe(true);
    expect(
      timeline.find((entry) => entry.name === 'fetchTransactions')?.start,
    ).toBe(timeline.find((entry) => entry.name === 'fetchGirls')?.end);
  });

  it('does not fetch season data when no season is available', async () => {
    season = null;
    useProfileStore();
    await vi.runAllTimersAsync();
    expect(timeline.map((entry) => entry.name)).toEqual(['profile', 'seasons']);
  });

  it('reports a rejected fetch without stopping other datasets', async () => {
    fail = 'fetchInventoryChecks';
    useProfileStore();
    await vi.runAllTimersAsync();
    expect(error).toHaveBeenCalledWith(new Error('fetchInventoryChecks'));
    expect(
      timeline.find((entry) => entry.name === 'fetchAllAuditSessions')?.end,
    ).toBeDefined();
  });
});
