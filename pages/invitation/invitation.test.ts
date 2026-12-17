import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { ref } from 'vue';
import InvitationPage from './[id].vue';

const id = '12345678-1234-1234-1234-123456789abc';
const route = { params: { id }, query: {} as Record<string, string> };
const user = ref<{ id: string } | null>(null);
const rpc = vi.fn();
const invalidate = vi.fn();
const fetchProfile = vi.fn();
const saveCurrentSeasonInProfile = vi.fn();
const seasons = { allSeasons: [{ id: 7 }], currentSeason: null as unknown };

vi.stubGlobal('definePageMeta', vi.fn());
vi.stubGlobal('useRoute', () => route);
vi.stubGlobal('useSupabaseClient', () => ({ rpc }));
vi.stubGlobal('useSupabaseUser', () => user);
vi.stubGlobal('useInvalidateSeasonAccess', () => invalidate);
vi.stubGlobal('useProfileStore', () => ({
  fetchProfile,
  saveCurrentSeasonInProfile,
}));
vi.stubGlobal('useSeasonsStore', () => seasons);

async function openPage() {
  const wrapper = mount(InvitationPage, {
    global: {
      stubs: {
        Button: {
          template: '<button @click="$emit(\'click\')">Accept</button>',
        },
        Message: { template: '<div><slot /></div>' },
        AuthForm: true,
        NuxtLink: true,
      },
    },
  });
  await flushPromises();
  return wrapper;
}

describe('collaborator invitation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    route.params.id = id;
    route.query = {};
    localStorage.clear();
    user.value = null;
    seasons.currentSeason = null;
    rpc.mockImplementation((name: string) =>
      Promise.resolve(
        name === 'get_collaborator_invitation'
          ? {
              data: [
                {
                  season_id: 7,
                  troop_number: '123',
                  year: 2026,
                  first_name: 'Alex',
                  last_name: 'Smith',
                },
              ],
              error: null,
            }
          : { data: 7, error: null },
      ),
    );
  });

  it('offers sign-in without redeeming for signed-out visitors', async () => {
    const wrapper = await openPage();
    expect(wrapper.text()).toContain('troop 123');
    expect(wrapper.findComponent({ name: 'AuthForm' }).exists()).toBe(true);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('asks signed-in visitors before accepting and selects the season', async () => {
    user.value = { id: 'user' };
    const wrapper = await openPage();
    expect(rpc).toHaveBeenCalledTimes(1);
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(rpc).toHaveBeenCalledWith('redeem_collaborator_invitation', {
      invitation_id: id,
    });
    expect(invalidate).toHaveBeenCalled();
    expect(seasons.currentSeason).toEqual({ id: 7 });
    expect(saveCurrentSeasonInProfile).toHaveBeenCalled();
    expect(wrapper.text()).toContain('now a collaborator');
  });

  it('redeems after returning from sign-in', async () => {
    user.value = { id: 'user' };
    route.query.authenticated = '1';
    localStorage.setItem(
      'pending-collaborator-invitation',
      JSON.stringify({ id, createdAt: Date.now() }),
    );
    const wrapper = await openPage();
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('now a collaborator');
    expect(localStorage.getItem('pending-collaborator-invitation')).toBeNull();
  });

  it('does not trust an authentication query flag without a local sign-in', async () => {
    user.value = { id: 'user' };
    route.query.authenticated = '1';
    const wrapper = await openPage();
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Would you like to connect');
  });

  it('shows unavailable invitations without offering sign-in', async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const wrapper = await openPage();
    expect(wrapper.text()).toContain('no longer available');
    expect(wrapper.findComponent({ name: 'AuthForm' }).exists()).toBe(false);
  });

  it('shows redemption errors without claiming success', async () => {
    user.value = { id: 'user' };
    rpc.mockResolvedValueOnce({
      data: [{ season_id: 7, troop_number: '123', year: 2026 }],
      error: null,
    });
    rpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'Already used' },
    });
    const wrapper = await openPage();
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('Already used');
    expect(wrapper.text()).not.toContain('now a collaborator');
  });
});
