import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useSeasonsStore } from '@/stores/seasons';
import { useCollaboratorsStore } from '@/stores/collaborators';
import type { Season } from '@/types/types';

describe('season access invalidation', () => {
  const invalidate = vi.fn();
  let error: { message: string } | null;

  beforeEach(() => {
    setActivePinia(createPinia());
    invalidate.mockReset();
    error = null;
    vi.stubGlobal('useInvalidateSeasonAccess', () => invalidate);
    vi.stubGlobal('useSupabaseUser', () => ({ value: { id: 'user-1' } }));
    vi.stubGlobal('useProfileStore', () => ({
      currentProfile: null,
      saveCurrentSeasonInProfile: vi.fn(),
    }));
    vi.stubGlobal('useSeasonsStore', () => ({ currentSeason: null }));
    vi.stubGlobal('useSupabaseClient', () => ({
      from: () => ({
        insert: () => ({
          error,
          select: () => ({ single: async () => ({ data: {}, error }) }),
        }),
        upsert: async () => ({ error }),
        update: () => ({ eq: async () => ({ error }) }),
        delete: () => ({ eq: async () => ({ error }) }),
      }),
    }));
  });

  it.each(['insert', 'upsert', 'delete'])(
    'invalidates after successful season %s, but not after failure',
    async (operation) => {
      const store = useSeasonsStore();
      const season = { id: 1, profile: 'user-1' } as Season;
      const mutate = async () => {
        if (operation === 'insert') await store.insertSeason(season);
        if (operation === 'upsert') await store.upsertSeason(season);
        if (operation === 'delete') {
          store.setActiveSeason(season);
          await store.deleteSeason();
        }
      };

      await mutate();
      expect(invalidate).toHaveBeenCalledTimes(1);
      error = { message: 'failed' };
      await mutate();
      expect(invalidate).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['add', 'update', 'delete'])(
    'invalidates after successful collaborator %s, but not after failure',
    async (operation) => {
      const store = useCollaboratorsStore();
      const permissions = {
        can_view_booths: true,
        can_edit_booths: false,
        can_view_inventory_checks: false,
        can_edit_inventory_checks: false,
      };
      const mutate = async () => {
        if (operation === 'add')
          await store.addCollaborator('user-2', 1, permissions);
        if (operation === 'update')
          await store.updateCollaborator(1, permissions);
        if (operation === 'delete') await store.deleteCollaborator(1);
      };

      await mutate();
      expect(invalidate).toHaveBeenCalledTimes(1);
      error = { message: 'failed' };
      await mutate();
      expect(invalidate).toHaveBeenCalledTimes(1);
    },
  );
});
