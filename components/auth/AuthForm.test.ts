import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import AuthForm from '@/components/auth/AuthForm.vue';

// Mock Supabase client
const mockSignInWithOtp = vi.fn();
const mockSignInWithOAuth = vi.fn();
const mockSupabaseClient = {
  auth: {
    signInWithOtp: mockSignInWithOtp,
    signInWithOAuth: mockSignInWithOAuth,
  },
};

vi.stubGlobal(
  'useSupabaseClient',
  vi.fn(() => mockSupabaseClient),
);
vi.stubGlobal('useRuntimeConfig', () => ({
  public: { appHostName: 'http://localhost:3000' },
}));
global.alert = vi.fn();

describe('AuthForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders form element', () => {
    const wrapper = mount(AuthForm, {
      global: {
        stubs: {
          Button: true,
          InputText: true,
        },
      },
    });

    expect(wrapper.find('form').exists()).toBe(true);
  });

  it('renders email label', () => {
    const wrapper = mount(AuthForm, {
      global: {
        stubs: {
          Button: true,
          InputText: true,
        },
      },
    });

    expect(wrapper.find('label[for="email1"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Email');
  });

  it('renders input and button components', () => {
    const wrapper = mount(AuthForm, {
      global: {
        stubs: {
          Button: true,
          InputText: true,
        },
      },
    });

    expect(wrapper.findComponent({ name: 'InputText' }).exists()).toBe(true);
    expect(wrapper.findComponent({ name: 'Button' }).exists()).toBe(true);
  });

  it('has correct form structure', () => {
    const wrapper = mount(AuthForm, {
      global: {
        stubs: {
          Button: true,
          InputText: true,
        },
      },
    });

    // Form should have submit prevention
    const form = wrapper.find('form');
    expect(form.exists()).toBe(true);
  });

  it('preserves the invitation in the email callback', async () => {
    mockSignInWithOtp.mockResolvedValue({ error: null });
    const wrapper = mount(AuthForm, {
      props: { invitationId: '12345678-1234-1234-1234-123456789abc' },
      global: { stubs: { InputText: true, Divider: true } },
    });
    await wrapper.find('form').trigger('submit');
    const callback = new URL(
      mockSignInWithOtp.mock.calls[0][0].options.emailRedirectTo,
    );
    expect(callback.pathname).toBe('/confirm');
    expect(callback.searchParams.get('invitation')).toBe(
      '12345678-1234-1234-1234-123456789abc',
    );
    expect(mockSignInWithOtp.mock.calls[0][0].options.data).toEqual({
      collaborator_invitation_id: '12345678-1234-1234-1234-123456789abc',
    });
  });

  it('does not attach invitation metadata to ordinary sign-in', async () => {
    mockSignInWithOtp.mockResolvedValue({ error: null });
    const wrapper = mount(AuthForm, {
      global: { stubs: { InputText: true, Divider: true } },
    });
    await wrapper.find('form').trigger('submit');
    expect(mockSignInWithOtp.mock.calls[0][0].options.data).toBeUndefined();
  });

  it('preserves the invitation in social sign-in callbacks', async () => {
    mockSignInWithOAuth.mockResolvedValue({ error: null });
    const wrapper = mount(AuthForm, {
      props: { invitationId: '12345678-1234-1234-1234-123456789abc' },
      global: { stubs: { InputText: true, Divider: true } },
    });
    const buttons = wrapper.findAll('button');
    await buttons
      .find((button) => button.text().includes('Google'))
      ?.trigger('click');
    await buttons
      .find((button) => button.text().includes('GitHub'))
      ?.trigger('click');
    expect(mockSignInWithOAuth).toHaveBeenCalledTimes(2);
    for (const [options] of mockSignInWithOAuth.mock.calls) {
      const callback = new URL(options.options.redirectTo);
      expect(callback.searchParams.get('invitation')).toBe(
        '12345678-1234-1234-1234-123456789abc',
      );
    }
  });
});
