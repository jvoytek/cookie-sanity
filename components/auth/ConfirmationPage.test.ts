import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { ref } from 'vue';
import ConfirmationPage from '@/components/auth/ConfirmationPage.vue';

const query: { invitation?: string } = {};
const fetchProfile = vi.fn();
vi.stubGlobal('useRoute', () => ({ query }));
vi.stubGlobal('useSupabaseUser', () => ref({ id: 'user' }));
vi.stubGlobal('useProfileStore', () => ({ fetchProfile }));

describe('ConfirmationPage', () => {
  beforeEach(() => {
    delete query.invitation;
    vi.clearAllMocks();
  });
  it('renders without crashing', () => {
    expect(() => {
      mount(ConfirmationPage, {
        global: {
          stubs: {
            Message: true,
            Card: true,
            Button: true,
          },
        },
      });
    }).not.toThrow();
  });

  it('mounts successfully', () => {
    const wrapper = mount(ConfirmationPage, {
      global: {
        stubs: {
          Message: true,
          Card: true,
          Button: true,
        },
      },
    });

    expect(wrapper.exists()).toBe(true);
  });

  it('returns to the invitation after authentication', async () => {
    query.invitation = '12345678-1234-1234-1234-123456789abc';
    mount(ConfirmationPage);
    await flushPromises();
    expect(navigateTo).toHaveBeenCalledWith(
      '/invitation/12345678-1234-1234-1234-123456789abc?authenticated=1',
    );
  });

  it('does not redirect to an arbitrary invitation path', async () => {
    query.invitation = '../../settings';
    mount(ConfirmationPage);
    await flushPromises();
    expect(navigateTo).toHaveBeenCalledWith('/');
  });
});
