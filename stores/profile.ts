import type { Database } from '@/types/supabase';
import type { User } from '@/types/types';

/*
ref()s become state properties
computed()s become getters
function()s become actions
*/

export const useProfileStore = defineStore('profile', () => {
  const supabaseClient = useSupabaseClient<Database>();
  const user = useSupabaseUser();
  const seasonsStore = useSeasonsStore();
  const cookiesStore = useCookiesStore();
  const girlsStore = useGirlsStore();
  const adultsStore = useAdultsStore();
  const badgesStore = useBadgesStore();
  const formsStore = useFormsStore();
  const eventsStore = useEventsStore();
  const ordersStore = useTransactionsStore();
  const accountsStore = useAccountsStore();
  const boothsStore = useBoothsStore();
  const depositsStore = useDepositsStore();
  const auditSessionsStore = useAuditSessionsStore();
  const inventoryChecksStore = useInventoryChecksStore();
  const notificationHelpers = useNotificationHelpers();

  /* State */
  const currentProfile = ref<User>();
  const display_name = ref<string>('');
  const currentSeasonId = ref<number>(-1);

  /* Computed */

  const isAdmin = computed(() => {
    return currentProfile.value?.is_admin ?? false;
  });

  /* Private Functions */

  const _supabaseFetchProfile = async () => {
    if (!user.value)
      return { data: null, error: { message: 'User not found' } };
    return await supabaseClient
      .from('profiles')
      .select(`*`)
      .eq('id', user.value.id)
      .single();
  };

  /* Actions */
  const fetchProfile = async () => {
    try {
      if (!user.value) return;
      const { data, error } = await _supabaseFetchProfile();
      if (error) throw error;

      // Set state in profile store
      currentProfile.value = (data as User) ?? [];
      display_name.value = currentProfile.value?.display_name ?? '';
      currentSeasonId.value = currentProfile.value?.season ?? -1;

      // Trigger state update for other stores depending on profile
      await seasonsStore.fetchSeasons();

      // Fetch collaborators data for the current season if it exists
      if (seasonsStore.currentSeason?.id) {
        const collaboratorsStore = useCollaboratorsStore();
        const load = async (fetch: () => Promise<void>) => {
          try {
            await fetch();
          } catch (error) {
            notificationHelpers.addError(error as Error);
          }
        };
        const cookies = load(() => cookiesStore.fetchCookies());
        const girls = load(() => girlsStore.fetchGirls());
        const transactions = girls.then(() =>
          load(() => ordersStore.fetchTransactions()),
        );

        await Promise.all([
          load(() => collaboratorsStore.fetchCollaborators()),
          cookies,
          load(() => cookiesStore.fetchDefaultCookieSets()),
          girls,
          load(() => adultsStore.fetchAdults()),
          load(() => badgesStore.fetchBadges()),
          load(() => formsStore.fetchForms()),
          load(() => eventsStore.fetchEvents()),
          transactions,
          load(() => accountsStore.fetchPayments()),
          load(() => boothsStore.fetchBoothSales()),
          load(() => depositsStore.fetchDeposits()),
          load(() => inventoryChecksStore.fetchInventoryChecks()),
          (async () => {
            await Promise.all([cookies, girls, transactions]);
            await load(async () => {
              await auditSessionsStore.fetchMostRecentAuditSession();
              await auditSessionsStore.fetchMatches();
              await auditSessionsStore.fetchAllAuditSessions(false);
            });
          })(),
        ]);
      }
    } catch (error) {
      notificationHelpers.addError(error as Error);
    }
  };

  const updateProfile = async (silent: boolean = false) => {
    try {
      if (!user.value?.id) return;
      const updates: {
        id: string;
        display_name?: string;
        season: number;
      } = {
        id: user.value.id,
        season: currentSeasonId.value,
      };

      // Only include display_name if it's not empty to avoid violating DB constraint
      if (display_name.value) {
        updates.display_name = display_name.value;
      }

      const { error } = await supabaseClient.from('profiles').upsert(updates);

      if (error) throw error;
      if (silent == false) {
        notificationHelpers.addSuccess('Profile Updated');
      }
    } catch (error) {
      notificationHelpers.addError(error as Error);
    }
  };

  const saveCurrentSeasonInProfile = async () => {
    if (!seasonsStore.currentSeason?.id) return;
    currentSeasonId.value = seasonsStore.currentSeason.id;
    await updateProfile(true);
  };

  fetchProfile();

  return {
    currentProfile,
    isAdmin,
    display_name,
    fetchProfile,
    updateProfile,
    saveCurrentSeasonInProfile,
  };
});
