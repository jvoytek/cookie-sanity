import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { h, ref } from 'vue';
import Invitations from '@/components/collaborators/Invitations.vue';

const row = {
  id: 'invite-1',
  season_id: 1,
  first_name: 'Ada',
  last_name: 'Lovelace',
  created_at: '2026-01-01T00:00:00Z',
  used_at: null,
  used_by: null,
};

interface InvitationViewModel {
  firstName: string;
  lastName: string;
  createVisible: boolean;
  deleteVisible: boolean;
  invitations: (typeof row)[];
  createInvitation: () => Promise<void>;
  copyInvitation: (invitation: typeof row) => Promise<void>;
  confirmDelete: (invitation: typeof row) => void;
  deleteInvitation: () => Promise<void>;
}

describe('collaborator invitations', () => {
  let order: ReturnType<typeof vi.fn>;
  let insert: ReturnType<typeof vi.fn>;
  let deleteSeason: ReturnType<typeof vi.fn>;
  let errors: ReturnType<typeof vi.fn>;
  let success: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    order = vi.fn().mockResolvedValue({ data: [row], error: null });
    insert = vi.fn().mockResolvedValue({ error: null });
    deleteSeason = vi.fn().mockResolvedValue({ error: null });
    errors = vi.fn();
    success = vi.fn();
    vi.stubGlobal('useSupabaseClient', () => ({
      from: vi.fn(() => ({
        select: vi.fn(() => ({ eq: vi.fn(() => ({ order })) })),
        insert,
        delete: vi.fn(() => ({ eq: vi.fn(() => ({ eq: deleteSeason })) })),
      })),
    }));
    vi.stubGlobal('useNotificationHelpers', () => ({
      addError: errors,
      addSuccess: success,
    }));
  });

  const render = async () => {
    const wrapper = mount(Invitations, {
      props: { seasonId: 1 },
      global: {
        stubs: ['InputText', 'Button', 'DataTable', 'Column', 'Dialog'],
      },
    });
    await flushPromises();
    return wrapper;
  };

  it('shows invitation statuses and opens the new invitation dialog', async () => {
    const invitation = ref({ ...row, used_at: null as string | null });
    const wrapper = mount(Invitations, {
      props: { seasonId: 1 },
      global: {
        stubs: {
          InputText: true,
          DataTable: { template: '<div><slot /></div>' },
          Column: {
            render() {
              return h('div', this.$slots.body?.({ data: invitation.value }));
            },
          },
          Button: {
            props: ['label'],
            template: '<button>{{ label }}</button>',
          },
          Dialog: {
            props: ['visible'],
            template:
              '<div v-if="visible"><slot /><slot name="footer" /></div>',
          },
        },
      },
    });
    await flushPromises();
    expect(wrapper.text()).toContain('Collaborator Invitations');
    expect(wrapper.text()).toContain('Active');
    expect(wrapper.find('#invitation-first-name').exists()).toBe(false);
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'New Invitation')!
      .trigger('click');
    expect(wrapper.find('#invitation-first-name').exists()).toBe(true);
    expect(wrapper.find('#invitation-last-name').exists()).toBe(true);
    invitation.value = { ...row, used_at: '2026-01-02T00:00:00Z' };
    await wrapper.setProps({ seasonId: 2 });
    expect(wrapper.text()).toContain('Used');
    expect(wrapper.find('#invitation-first-name').exists()).toBe(false);
  });

  it('creates trimmed invitations and reloads the list', async () => {
    const wrapper = await render();
    const vm = wrapper.vm as unknown as InvitationViewModel;
    vm.createVisible = true;
    vm.firstName = ' Ada ';
    vm.lastName = ' Lovelace ';
    await vm.createInvitation();
    expect(insert).toHaveBeenCalledWith({
      season_id: 1,
      first_name: 'Ada',
      last_name: 'Lovelace',
    });
    expect(order).toHaveBeenCalledTimes(2);
    expect(vm.firstName).toBe('');
    expect(vm.createVisible).toBe(false);
    vm.firstName = ' ';
    vm.lastName = 'Test';
    await vm.createInvitation();
    expect(insert).toHaveBeenCalledTimes(1);
    expect(errors).toHaveBeenCalled();
  });

  it('copies share text and reports clipboard failures', async () => {
    const wrapper = await render();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    await (wrapper.vm as unknown as InvitationViewModel).copyInvitation(row);
    expect(writeText).toHaveBeenCalledWith(
      expect.stringMatching(/sign up or log in.*\/invitation\/invite-1/),
    );
    writeText.mockRejectedValueOnce(new Error('Clipboard unavailable'));
    await (wrapper.vm as unknown as InvitationViewModel).copyInvitation(row);
    expect(errors).toHaveBeenCalledWith(expect.any(Error));
  });

  it('requires confirmation and keeps the dialog open when deletion fails', async () => {
    const wrapper = await render();
    const vm = wrapper.vm as unknown as InvitationViewModel;
    await vm.deleteInvitation();
    expect(deleteSeason).not.toHaveBeenCalled();
    vm.confirmDelete(row);
    expect(vm.deleteVisible).toBe(true);
    deleteSeason.mockResolvedValueOnce({ error: new Error('Failed') });
    await vm.deleteInvitation();
    expect(vm.deleteVisible).toBe(true);
    expect(errors).toHaveBeenCalled();
    await vm.deleteInvitation();
    expect(deleteSeason).toHaveBeenCalledWith('season_id', 1);
    expect(vm.deleteVisible).toBe(false);
    expect(order).toHaveBeenCalledTimes(2);
  });

  it('clears and reloads on season change, ignoring stale results', async () => {
    let resolveOld!: (result: unknown) => void;
    order.mockReturnValueOnce(new Promise((resolve) => (resolveOld = resolve)));
    const wrapper = mount(Invitations, {
      props: { seasonId: 1 },
      global: {
        stubs: ['InputText', 'Button', 'DataTable', 'Column', 'Dialog'],
      },
    });
    const vm = wrapper.vm as unknown as InvitationViewModel;
    await wrapper.setProps({ seasonId: 2 });
    await flushPromises();
    expect(vm.invitations).toEqual([row]);
    resolveOld({ data: [{ ...row, id: 'stale' }], error: null });
    await flushPromises();
    expect(vm.invitations).toEqual([row]);
  });
});
