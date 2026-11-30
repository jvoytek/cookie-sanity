type SeasonAccessState = {
  userId: string | null;
  hasSeasons: boolean | null;
  checkedAt: number;
  version: number;
};

// Bound staleness for changes made in other sessions; database RLS remains authoritative.
const maxAge = 30_000;
// In-flight work is scoped to the Nuxt app, never to the server process.
const runtimes = new WeakMap<
  object,
  {
    pending?: {
      userId: string;
      version: number;
      promise: Promise<boolean | undefined>;
    };
  }
>();

const accessState = () =>
  useState<SeasonAccessState>('season-access', () => ({
    userId: null,
    hasSeasons: null,
    checkedAt: 0,
    version: 0,
  }));

const invalidate = (state: ReturnType<typeof accessState>) => {
  state.value = {
    userId: null,
    hasSeasons: null,
    checkedAt: 0,
    version: state.value.version + 1,
  };
};

export const useInvalidateSeasonAccess = () => {
  const state = accessState();
  return () => invalidate(state);
};

export const useSeasonAccess = () => {
  const app = useNuxtApp();
  const state = accessState();
  const user = useSupabaseUser();
  const supabase = useSupabaseClient();
  let runtime = runtimes.get(app);
  if (!runtime) {
    runtime = {};
    runtimes.set(app, runtime);
    watch(
      () => user.value?.id,
      () => invalidate(state),
      { flush: 'sync' },
    );
  }

  const check = async (): Promise<boolean | undefined> => {
    const userId = user.value?.id;
    if (!userId) return;

    const age = Date.now() - state.value.checkedAt;
    if (
      state.value.userId === userId &&
      state.value.hasSeasons !== null &&
      age >= 0 &&
      age < maxAge
    ) {
      return state.value.hasSeasons;
    }

    const version = state.value.version;
    const pending =
      runtime.pending?.userId === userId && runtime.pending.version === version
        ? runtime.pending.promise
        : undefined;
    const promise =
      pending ??
      (async () => {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();

        if (profileError || !profileData) return;

        const [ownedResult, collaboratedResult] = await Promise.all([
          supabase.from('seasons').select('*').eq('profile', profileData.id),
          supabase.from('seasons').select(`*,
        season_collaborators!inner(profile_id)`),
        ]);
        if (ownedResult.error || collaboratedResult.error) return;
        if (!ownedResult.data || !collaboratedResult.data) return;
        if (user.value?.id !== userId || state.value.version !== version)
          return;

        const hasSeasons =
          ownedResult.data.length > 0 || collaboratedResult.data.length > 0;
        state.value = { userId, hasSeasons, checkedAt: Date.now(), version };
        return hasSeasons;
      })();

    runtime.pending = { userId, version, promise };
    let result: boolean | undefined;
    try {
      result = await promise;
    } finally {
      if (runtime.pending?.promise === promise) runtime.pending = undefined;
    }
    if (user.value?.id !== userId || state.value.version !== version) {
      return check();
    }
    return result;
  };

  return { check };
};
