import type { Database } from '@/types/supabase';
import type { Adult, Badge, Girl } from '@/types/types';
import { formatPersonDisplayName } from '@/shared/utils/personDisplay';

/*
ref()s become state properties
computed()s become getters
function()s become actions
*/

export const useGirlsStore = defineStore('girls', () => {
  const supabaseClient = useSupabaseClient<Database>();
  const user = useSupabaseUser();
  const profileStore = useProfileStore();
  const seasonsStore = useSeasonsStore();
  const adultsStore = useAdultsStore();
  const notificationHelpers = useNotificationHelpers();

  /* State */
  const allGirls = ref<Girl[]>([]);

  /* Computed */

  const girlOptions = computed(() => {
    const girlOptions = allGirls.value.map((girl) => ({
      label: _getGirlDisplayName(girl),
      value: girl.id,
    }));
    console.log('girlOptions computed:', girlOptions);
    return girlOptions;
  });

  /* Private Functions */

  const _getGirlDisplayName = (girl: Girl) => {
    return formatPersonDisplayName(girl, {
      usePreferredName: true,
      abbreviateLastName: true,
    });
  };

  const _updateGirl = (girl: Girl) => {
    const index = allGirls.value.findIndex((c) => c.id === girl.id);
    if (index !== -1) {
      allGirls.value[index] = girl;
    }
  };

  const _sortGirls = () => {
    allGirls.value.sort((a, b) => {
      const theNameA = a.preferred_name || a.first_name;
      const theNameB = b.preferred_name || b.first_name;
      return theNameA < theNameB ? -1 : theNameA > theNameB ? 1 : 0;
    });
  };

  const _addGirl = (girl: Girl) => {
    allGirls.value.push(girl);
  };

  const _removeGirl = (girl: Girl) => {
    const index = allGirls.value.findIndex((c) => c.id === girl.id);
    if (index !== -1) {
      allGirls.value.splice(index, 1);
    }
  };

  const _supabaseFetchGirls = async () => {
    if (!profileStore.currentProfile?.id || !seasonsStore.currentSeason?.id)
      return { data: [], error: { message: 'Profile or season not found' } };

    return await supabaseClient
      .from('sellers')
      .select(`*`)
      .eq('season', seasonsStore.currentSeason.id)
      .order('first_name');
  };

  const _supabaseFetchGirlsBySeason = async (seasonId: number) => {
    if (!profileStore.currentProfile?.id)
      return { data: [], error: { message: 'Profile not found' } };

    return await supabaseClient
      .from('sellers')
      .select(`*`)
      .eq('season', seasonId)
      .order('first_name');
  };

  const _supabaseInsertGirl = async (girl: Girl) => {
    return await supabaseClient.from('sellers').insert(girl).select().single();
  };

  const _supabaseInsertMultipleGirls = async (girls: Girl[]) => {
    return await supabaseClient.from('sellers').insert(girls).select();
  };

  const _supabaseFetchAdultsBySeason = async (seasonId: number) => {
    return await supabaseClient
      .from('adults')
      .select(`*`)
      .eq('season', seasonId);
  };

  const _supabaseInsertMultipleAdults = async (
    adults: Database['public']['Tables']['adults']['Insert'][],
  ) => {
    return await supabaseClient.from('adults').insert(adults).select();
  };

  const _supabaseFetchBadgesBySeason = async (seasonId: number) => {
    return await supabaseClient
      .from('badges')
      .select(`*`)
      .eq('season', seasonId)
      .order('program_level')
      .order('name');
  };

  const _supabaseInsertMultipleBadges = async (
    badges: Database['public']['Tables']['badges']['Insert'][],
  ) => {
    return await supabaseClient.from('badges').insert(badges).select();
  };

  const _supabaseDeleteGirl = async (girl: Girl) => {
    return await supabaseClient.from('sellers').delete().eq('id', girl.id);
  };

  function _findIndexById(id: number) {
    let index = -1;

    for (let i = 0; i < allGirls.value.length; i++) {
      if (allGirls.value[i].id === id) {
        index = i;
        break;
      }
    }
    return index;
  }

  /* Actions */

  const fetchGirls = async () => {
    try {
      if (!profileStore.currentProfile?.id || !seasonsStore.currentSeason?.id)
        return;

      const { data, error } = await _supabaseFetchGirls();
      if (error) throw error;
      allGirls.value = data ?? [];
      _sortGirls();
    } catch (error) {
      notificationHelpers.addError(error as Error);
    }
  };

  const insertGirl = async (girl: Girl) => {
    if (!user.value?.id) {
      notificationHelpers.addError(new Error('No user found'));
      return;
    }

    girl.profile = user.value.id;
    try {
      const { data, error } = await _supabaseInsertGirl(girl);

      if (error) throw error;

      _addGirl(data as Girl);
      _sortGirls();
      notificationHelpers.addSuccess('Girl Created');
    } catch (error) {
      notificationHelpers.addError(error as Error);
    }
  };

  const upsertGirl = async (girl: Girl) => {
    try {
      const { error } = await supabaseClient.from('sellers').upsert(girl);

      if (error) throw error;

      _updateGirl(girl);
      _sortGirls();
      notificationHelpers.addSuccess('Girl Updated');
    } catch (error) {
      notificationHelpers.addError(error as Error);
    }
  };

  const deleteGirl = async (girl: Girl) => {
    try {
      const { error } = await _supabaseDeleteGirl(girl);

      if (error) throw error;

      _removeGirl(girl);
      await adultsStore.removeGirlFromAdults(girl.id);
      notificationHelpers.addSuccess('Girl Deleted');
    } catch (error) {
      notificationHelpers.addError(error as Error);
    }
  };

  const getGirlById = (id: number) => {
    return allGirls.value ? allGirls.value[_findIndexById(id)] : null;
  };

  const getGirlNameById = (id: number) => {
    const theGirl = getGirlById(id);
    if (theGirl) {
      return _getGirlDisplayName(theGirl);
    }
    return 'No girl found';
  };

  const getGirlNamesByIdList = (idList: number[] | null | undefined) => {
    if (!idList || !Array.isArray(idList)) {
      return '';
    }
    return idList.map((id) => getGirlNameById(id)).join(', ');
  };

  const getGirlsByIdList = (idList: number[] | null | undefined) => {
    if (!idList || !Array.isArray(idList)) {
      return [];
    }
    return idList
      .map((id) => getGirlById(id))
      .filter((girl): girl is Girl => girl !== null);
  };

  const getGirlIdByName = (name: string) => {
    try {
      if (typeof name !== 'string') return null;
      const [first_name, last_name] = name.split(' ');
      const matchingGirl = allGirls.value.find(
        (girl) =>
          girl.first_name === first_name && girl.last_name === last_name,
      );
      return matchingGirl?.id ?? null;
    } catch (error) {
      notificationHelpers.addError(error as Error);
    }
  };

  const fetchGirlsBySeason = async (seasonId: number) => {
    try {
      if (!profileStore.currentProfile?.id) return [];

      const { data, error } = await _supabaseFetchGirlsBySeason(seasonId);
      if (error) throw error;
      return data ?? [];
    } catch (error) {
      notificationHelpers.addError(error as Error);
      return [];
    }
  };

  const copyGirlsFromSeason = async (girls: Girl[], targetSeasonId: number) => {
    if (!user.value?.id || !profileStore.currentProfile?.id) {
      notificationHelpers.addError(new Error('No user or profile found'));
      return;
    }

    try {
      // Create new girls with updated season and profile, removing id and created_at
      // TypeScript will infer the correct type by omitting id and created_at
      const girlsToCopy: Omit<Girl, 'id' | 'created_at'>[] = girls.map(
        (girl) => {
          const { id, created_at, ...girlData } = girl;
          return {
            ...girlData,
            season: targetSeasonId,
            profile: user.value!.id,
            forms: [],
            badges_earned: [],
            badges_received: [],
          };
        },
      );

      const { data, error } = await _supabaseInsertMultipleGirls(girlsToCopy);

      if (error) throw error;

      // Add the new girls to the store
      if (data) {
        data.forEach((girl) => _addGirl(girl as Girl));
        _sortGirls();

        const sourceSeasonId = girls[0]?.season;
        if (sourceSeasonId) {
          const getGirlMatchKey = (girl: Girl) => {
            return [
              girl.first_name,
              girl.last_name,
              girl.preferred_name ?? '',
              girl.email ?? '',
            ].join('::');
          };

          const copiedGirlsByKey = new Map<string, Girl[]>();
          (data as Girl[]).forEach((copiedGirl) => {
            const key = getGirlMatchKey(copiedGirl);
            if (!copiedGirlsByKey.has(key)) {
              copiedGirlsByKey.set(key, []);
            }
            copiedGirlsByKey.get(key)!.push(copiedGirl);
          });

          const girlIdMap = new Map<number, number>();
          const badgeIdMap = new Map<number, number>();
          girls.forEach((sourceGirl) => {
            const matchingGirls = copiedGirlsByKey.get(
              getGirlMatchKey(sourceGirl),
            );
            const copiedGirl = matchingGirls?.shift();
            if (copiedGirl?.id) {
              girlIdMap.set(sourceGirl.id, copiedGirl.id);
            }
          });

          const { data: sourceBadges, error: sourceBadgesError } =
            await _supabaseFetchBadgesBySeason(sourceSeasonId);
          if (sourceBadgesError) throw sourceBadgesError;

          const sourceBadgesList = (sourceBadges as Badge[]) ?? [];
          const { data: targetBadges, error: targetBadgesError } =
            await _supabaseFetchBadgesBySeason(targetSeasonId);
          if (targetBadgesError) throw targetBadgesError;

          const getBadgeMatchKey = (badge: Badge) =>
            [badge.name, badge.program_level, badge.url ?? ''].join('::');

          const targetBadgesByKey = new Map<string, Badge[]>();
          ((targetBadges as Badge[]) ?? []).forEach((targetBadge) => {
            const key = getBadgeMatchKey(targetBadge);
            if (!targetBadgesByKey.has(key)) {
              targetBadgesByKey.set(key, []);
            }
            targetBadgesByKey.get(key)!.push(targetBadge);
          });

          const badgesToCopy: Database['public']['Tables']['badges']['Insert'][] =
            sourceBadgesList
              .filter((sourceBadge) => {
                const existingBadge = targetBadgesByKey.get(
                  getBadgeMatchKey(sourceBadge),
                )?.[0];
                if (existingBadge?.id) {
                  badgeIdMap.set(sourceBadge.id, existingBadge.id);
                  return false;
                }
                return true;
              })
              .map((badge) => {
                const {
                  id: _id,
                  created_at: _createdAt,
                  updated_at: _updatedAt,
                  ...badgeData
                } = badge;
                return {
                  ...badgeData,
                  season: targetSeasonId,
                  profile: user.value!.id,
                };
              });

          if (badgesToCopy.length > 0) {
            const { data: copiedBadges, error: copiedBadgesError } =
              await _supabaseInsertMultipleBadges(badgesToCopy);
            if (copiedBadgesError) throw copiedBadgesError;

            const copiedBadgesByKey = new Map<string, Badge[]>();
            ((copiedBadges as Badge[]) ?? []).forEach((copiedBadge) => {
              const key = getBadgeMatchKey(copiedBadge);
              if (!copiedBadgesByKey.has(key)) {
                copiedBadgesByKey.set(key, []);
              }
              copiedBadgesByKey.get(key)!.push(copiedBadge);
            });

            sourceBadgesList.forEach((sourceBadge) => {
              if (badgeIdMap.has(sourceBadge.id)) return;
              const matchingBadges = copiedBadgesByKey.get(
                getBadgeMatchKey(sourceBadge),
              );
              const copiedBadge = matchingBadges?.shift();
              if (copiedBadge?.id) {
                badgeIdMap.set(sourceBadge.id, copiedBadge.id);
              }
            });
          }

          (data as Girl[]).forEach((copiedGirl) => {
            const sourceGirl = girls.find(
              (girl) => girlIdMap.get(girl.id) === copiedGirl.id,
            );
            if (!sourceGirl) return;

            copiedGirl.badges_earned = (sourceGirl.badges_earned ?? [])
              .map((badgeId) => badgeIdMap.get(badgeId))
              .filter((badgeId): badgeId is number => badgeId !== undefined);
            copiedGirl.badges_received = (sourceGirl.badges_received ?? [])
              .map((badgeId) => badgeIdMap.get(badgeId))
              .filter((badgeId): badgeId is number => badgeId !== undefined);
          });

          const copiedGirlsWithBadgeMappings = (data as Girl[]).filter(
            (copiedGirl) =>
              copiedGirl.badges_earned.length > 0 ||
              copiedGirl.badges_received.length > 0,
          );

          for (const copiedGirl of copiedGirlsWithBadgeMappings) {
            const { error: updateCopiedGirlError } = await supabaseClient
              .from('sellers')
              .update({
                badges_earned: copiedGirl.badges_earned,
                badges_received: copiedGirl.badges_received,
              })
              .eq('id', copiedGirl.id);
            if (updateCopiedGirlError) throw updateCopiedGirlError;
          }

          const sourceGirlIds = new Set(
            girls.map((sourceGirl) => sourceGirl.id),
          );
          const { data: sourceAdults, error: sourceAdultsError } =
            await _supabaseFetchAdultsBySeason(sourceSeasonId);
          if (sourceAdultsError) throw sourceAdultsError;

          const adultsToCopy: Database['public']['Tables']['adults']['Insert'][] =
            (sourceAdults as Adult[])
              .filter((adult) =>
                (adult.sellers ?? []).some((sellerId) =>
                  sourceGirlIds.has(sellerId),
                ),
              )
              .map((adult) => {
                const { id: _id, created_at: _createdAt, ...adultData } = adult;
                const mappedSellers = (adult.sellers ?? [])
                  .map((sellerId) => girlIdMap.get(sellerId))
                  .filter(
                    (sellerId): sellerId is number => sellerId !== undefined,
                  );

                return {
                  ...adultData,
                  season: targetSeasonId,
                  profile: user.value!.id,
                  sellers: mappedSellers,
                  forms: [],
                };
              })
              // Keep only adults that still relate to at least one copied girl in
              // the target season.
              .filter((adult) => adult.sellers && adult.sellers.length > 0);

          if (adultsToCopy.length > 0) {
            const { error: copiedAdultsError } =
              await _supabaseInsertMultipleAdults(adultsToCopy);
            if (copiedAdultsError) throw copiedAdultsError;
            if (typeof adultsStore.fetchAdults === 'function') {
              await adultsStore.fetchAdults();
            }
          }
        }
      }

      notificationHelpers.addSuccess(
        `${girls.length} girl${girls.length > 1 ? 's' : ''} copied successfully`,
      );
    } catch (error) {
      notificationHelpers.addError(error as Error);
    }
  };

  return {
    fetchGirls,
    allGirls,
    girlOptions,
    insertGirl,
    upsertGirl,
    deleteGirl,
    getGirlNameById,
    getGirlNamesByIdList,
    getGirlsByIdList,
    getGirlById,
    getGirlIdByName,
    fetchGirlsBySeason,
    copyGirlsFromSeason,
  };
});
