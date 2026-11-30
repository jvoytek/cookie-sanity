import { describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import { useAuditSessionsStore } from '@/stores/auditSessions';

describe('startup audit sessions', () => {
  it('uses one active-session query and clears selection on an empty season', async () => {
    setActivePinia(createPinia());
    const season = { currentSeason: { id: 1 } };
    const sessions = [
      { id: 'new', parsed_rows: [{ row: 1 }] },
      { id: 'old', parsed_rows: [] },
    ];
    const order = vi
      .fn()
      .mockResolvedValueOnce({ data: sessions, error: null })
      .mockResolvedValueOnce({ data: [], error: null });
    const query = {
      select: vi.fn(),
      eq: vi.fn(),
      neq: vi.fn(),
      order,
    };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.neq.mockReturnValue(query);
    vi.stubGlobal('useSupabaseClient', () => ({ from: () => query }));
    vi.stubGlobal('useSupabaseUser', () => ({ value: { id: 'user' } }));
    vi.stubGlobal('useSeasonsStore', () => season);
    vi.stubGlobal('useTransactionsStore', () => ({}));
    vi.stubGlobal('useNotificationHelpers', () => ({ addError: vi.fn() }));
    vi.stubGlobal('$fetch', vi.fn().mockResolvedValue({}));

    const store = useAuditSessionsStore();
    await store.fetchMostRecentAuditSession(true);
    await nextTick();
    expect(order).toHaveBeenCalledTimes(1);
    expect(store.allAuditSessions).toEqual(sessions);
    expect(store.selectedAuditSessionIds).toEqual(['new']);
    expect(store.selectedAuditSessions).toEqual([sessions[0]]);
    expect(store.numParsedRows).toBe(1);

    season.currentSeason.id = 2;
    await store.fetchMostRecentAuditSession(true);
    expect(query.eq).toHaveBeenCalledWith('season', 2);
    expect(store.allAuditSessions).toEqual([]);
    expect(store.selectedAuditSessionIds).toEqual([]);
    expect(store.selectedAuditSessions).toEqual([]);
    expect(store.numParsedRows).toBe(0);
    expect(store.perfectMatches).toEqual([]);
    expect(store.unmatchedOrders).toEqual([]);
  });
});
