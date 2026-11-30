import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import {
  useInvalidateSeasonAccess,
  useSeasonAccess,
} from '@/composables/useSeasonAccess';

type Result = { data: unknown; error: unknown };
const requests: string[] = [];
let app: object;
let states: Map<object, Map<string, ReturnType<typeof ref>>>;
let user: ReturnType<typeof ref<{ id: string } | null>>;
let profile: Result;
let owned: Result;
let collaborated: Result;
let delay: number;

vi.stubGlobal('defineNuxtRouteMiddleware', (handler: unknown) => handler);
vi.stubGlobal('useNuxtApp', () => app);
vi.stubGlobal('useState', (key: string, initial: () => unknown) => {
  let state = states.get(app);
  if (!state) states.set(app, (state = new Map()));
  if (!state.has(key)) state.set(key, ref(initial()));
  return state.get(key);
});
vi.stubGlobal('useSupabaseUser', () => user);
vi.stubGlobal('useSeasonAccess', useSeasonAccess);
vi.stubGlobal('useSupabaseClient', () => ({
  from(table: string) {
    requests.push(table);
    const result = (value: Result) =>
      new Promise<Result>((resolve) => setTimeout(() => resolve(value), delay));
    return {
      select: () =>
        table === 'profiles'
          ? { eq: () => ({ single: () => result(profile) }) }
          : Object.assign(result(collaborated), {
              eq: () => result(owned),
            }),
    };
  },
}));

const { default: middleware } = await import('./season.global');
const navigate = (path = '/orders') =>
  middleware({ path } as never, {} as never);

describe('season navigation', () => {
  beforeEach(() => {
    app = {};
    states = new Map();
    user = ref({ id: 'user-1' });
    profile = { data: { id: 'user-1' }, error: null };
    owned = { data: [{ id: 1 }], error: null };
    collaborated = { data: [], error: null };
    delay = 0;
    requests.length = 0;
    vi.mocked(navigateTo).mockReset();
  });

  it('avoids the repeated waterfall', async () => {
    delay = 20;
    const start = performance.now();
    await navigate();
    const first = performance.now();
    await navigate('/girls');
    const second = performance.now();

    console.info('navigation waterfall', {
      requests: [...requests],
      firstMs: Math.round(first - start),
      secondMs: Math.round(second - first),
    });
    expect(requests).toEqual(['profiles', 'seasons', 'seasons']);
  });

  it.each(['/login', '/confirm', '/request', '/settings'])(
    'skips excluded route %s',
    async (path) => {
      await navigate(path);
      expect(requests).toEqual([]);
    },
  );

  it('skips unauthenticated users', async () => {
    user.value = null;
    await navigate();
    expect(requests).toEqual([]);
  });

  it.each([
    [[{ id: 1 }], []],
    [[], [{ id: 2 }]],
  ])(
    'allows owned or collaborated seasons',
    async (ownedData, collaboratedData) => {
      owned.data = ownedData;
      collaborated.data = collaboratedData;
      await navigate();
      expect(navigateTo).not.toHaveBeenCalled();
    },
  );

  it('redirects when neither query finds a season', async () => {
    owned.data = [];
    await navigate();
    await navigate('/girls');
    expect(navigateTo).toHaveBeenCalledTimes(2);
    expect(navigateTo).toHaveBeenCalledWith('/settings');
    expect(requests).toHaveLength(3);
  });

  it.each(['profile', 'owned', 'collaborated'])(
    'does not redirect or cache a %s query error',
    async (failure) => {
      if (failure === 'profile') profile.error = {};
      if (failure === 'owned') owned.error = {};
      if (failure === 'collaborated') collaborated.error = {};
      owned.data = [];
      await navigate();
      await navigate();
      expect(navigateTo).not.toHaveBeenCalled();
      expect(requests.filter((table) => table === 'profiles')).toHaveLength(2);
    },
  );

  it('invalidates after auth changes, even when the same user signs back in', async () => {
    await navigate();
    user.value = null;
    user.value = { id: 'user-1' };
    await navigate();
    user.value = { id: 'user-2' };
    await navigate();
    expect(requests.filter((table) => table === 'profiles')).toHaveLength(3);
  });

  it('refreshes after invalidation and expiry', async () => {
    await navigate();
    useInvalidateSeasonAccess()();
    await navigate();
    const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 30_001);
    await navigate();
    now.mockRestore();
    expect(requests.filter((table) => table === 'profiles')).toHaveLength(3);
  });

  it('coalesces concurrent checks and retries invalidated results', async () => {
    delay = 10;
    owned.data = [];
    const first = navigate();
    const second = navigate('/girls');
    useInvalidateSeasonAccess()();
    await Promise.all([first, second]);
    expect(requests).toHaveLength(6);
    expect(navigateTo).toHaveBeenCalledTimes(2);
    expect(navigateTo).toHaveBeenCalledWith('/settings');
  });

  it('rechecks the current user when authentication changes mid-flight', async () => {
    delay = 10;
    const navigation = navigate();
    user.value = { id: 'user-2' };
    owned.data = [];
    await navigation;
    expect(requests).toHaveLength(6);
    expect(navigateTo).toHaveBeenCalledWith('/settings');
  });

  it('isolates separate SSR app instances', async () => {
    await navigate();
    app = {};
    owned.data = [];
    await navigate();
    expect(requests).toHaveLength(6);
    expect(navigateTo).toHaveBeenCalledWith('/settings');
  });

  it('reuses hydrated state for the same user', async () => {
    await navigate();
    const serverState = states.get(app)!;
    app = {};
    states.set(app, serverState);
    await navigate();
    expect(requests).toHaveLength(3);
  });
});
