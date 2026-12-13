import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import BoothSaleActions from './BoothSaleActions.vue';

const Button = {
  props: ['ariaLabel'],
  emits: ['click'],
  template:
    '<button :aria-label="ariaLabel" @click="$emit(\'click\', $event)"><slot /></button>',
};
const Menu = {
  props: ['model'],
  template:
    '<div><button v-for="item in model" :key="item.label" @click="item.command()">{{ item.label }}</button></div>',
};

describe('BoothSaleActions', () => {
  const sale = {
    id: 1,
    status: null,
    inventory_type: 'troop',
    cookies_sold: null,
    location: 'Market',
  };

  function actions(type: string, overrides = {}) {
    const store = {
      setActiveBoothSale: vi.fn(),
      markCommittedBoothSale: vi.fn(),
      unmarkCommittedBoothSale: vi.fn(),
      archiveBoothSale: vi.fn(),
      unarchiveBoothSale: vi.fn(),
      openRecordSalesDialog: vi.fn(),
      openDistributeSalesDialog: vi.fn(),
      boothDialogVisible: false,
      deleteBoothSaleDialogVisible: false,
    };
    vi.stubGlobal('useBoothsStore', () => store);
    const wrapper = mount(BoothSaleActions, {
      props: { sale: { ...sale, ...overrides } as never, type: type as never },
      global: {
        stubs: {
          Button,
          Menu,
          NuxtLink: true,
          BoothSaleAddToCalendarButton: true,
        },
        directives: { tooltip: {} },
      },
    });
    return { wrapper, store };
  }

  it('opens edit and record dialogs and offers commit and archive', async () => {
    const { wrapper, store } = actions('upcoming');
    await wrapper.get('[aria-label="Edit Sale"]').trigger('click');
    expect(store.setActiveBoothSale).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1 }),
    );
    expect(store.boothDialogVisible).toBe(true);
    await wrapper.get('[aria-label="Mark as Committed"]').trigger('click');
    expect(store.markCommittedBoothSale).toHaveBeenCalledOnce();
    await wrapper.get('[aria-label="Record Sales"]').trigger('click');
    expect(store.openRecordSalesDialog).toHaveBeenCalledOnce();
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Archive Booth Sale')!
      .trigger('click');
    expect(store.archiveBoothSale).toHaveBeenCalledOnce();
  });

  it('shows uncommit or distribute actions only when appropriate', () => {
    const committed = actions('past', { status: 'committed' }).wrapper;
    expect(committed.find('[aria-label="Unmark as Committed"]').exists()).toBe(
      true,
    );
    expect(committed.find('[aria-label="Mark as Committed"]').exists()).toBe(
      false,
    );
    const recorded = actions('recorded', { cookies_sold: { abc: 2 } }).wrapper;
    expect(
      recorded.find('[aria-label="Distribute Sales to Girls"]').exists(),
    ).toBe(true);
    expect(recorded.find('[aria-label="Mark as Committed"]').exists()).toBe(
      false,
    );
  });

  it('offers unarchive, duplicate and delete for archived sales', async () => {
    const { wrapper, store } = actions('archived', { status: 'archived' });
    expect(wrapper.find('[aria-label="Edit Sale"]').exists()).toBe(false);
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Unarchive Booth Sale')!
      .trigger('click');
    expect(store.unarchiveBoothSale).toHaveBeenCalledOnce();
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Duplicate Booth Sale')!
      .trigger('click');
    expect(store.setActiveBoothSale).toHaveBeenCalledWith(
      expect.objectContaining({ status: null, location: 'Market' }),
    );
    expect(store.setActiveBoothSale.mock.calls[0][0]).not.toHaveProperty('id');
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Delete Booth Sale')!
      .trigger('click');
    expect(store.deleteBoothSaleDialogVisible).toBe(true);
  });
});
