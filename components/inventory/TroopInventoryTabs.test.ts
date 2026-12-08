import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createTestingPinia } from '@pinia/testing';
import TroopInventoryTabs from '@/components/inventory/TroopInventoryTabs.vue';

describe('TroopInventoryTabs', () => {
  it('renders without crashing', () => {
    expect(() => {
      mount(TroopInventoryTabs, {
        global: {
          plugins: [createTestingPinia()],
          stubs: {
            TabView: true,
            TabPanel: true,
            TroopCurrentInventoryDataTable: true,
            DataTable: true,
            Column: true,
            Button: true,
          },
        },
      });
    }).not.toThrow();
  });

  it('mounts successfully', () => {
    const wrapper = mount(TroopInventoryTabs, {
      global: {
        plugins: [createTestingPinia()],
        stubs: {
          TabView: true,
          TabPanel: true,
          TroopCurrentInventoryDataTable: true,
          DataTable: true,
          Column: true,
          Button: true,
        },
      },
    });

    expect(wrapper.exists()).toBe(true);
  });
});

describe('adding needed cookies', () => {
  const globals = globalThis as unknown as {
    useCookiesStore: () => unknown;
    useTransactionHelpers: () => unknown;
    useTransactionsStore: () => unknown;
  };
  const originalCookiesStore = globals.useCookiesStore;
  const originalTransactionHelpers = globals.useTransactionHelpers;
  const originalTransactionsStore = globals.useTransactionsStore;

  afterEach(() => {
    globals.useCookiesStore = originalCookiesStore;
    globals.useTransactionHelpers = originalTransactionHelpers;
    globals.useTransactionsStore = originalTransactionsStore;
  });

  it('opens editable drafts from the selected current projection without saving', async () => {
    const inventory = [
      {
        abbreviation: 'ABC',
        is_virtual: false,
        afterPending: -5,
        afterPendingIncludingRequests: -8,
        afterPendingIncludingBooths: -12,
      },
      {
        abbreviation: 'DEF',
        is_virtual: false,
        afterPending: 4,
        afterPendingIncludingRequests: 0,
        afterPendingIncludingBooths: -2,
      },
      {
        abbreviation: 'VIRTUAL',
        is_virtual: true,
        afterPending: -1,
        afterPendingIncludingRequests: -3,
        afterPendingIncludingBooths: -4,
      },
    ];
    const getInventory = vi.fn(() => inventory);
    const editTransaction = vi.fn();
    const insertNewTransaction = vi.fn();
    globals.useCookiesStore = () => ({
      allCookiesWithInventoryTotals: getInventory,
    });
    globals.useTransactionHelpers = () => ({ editTransaction });
    globals.useTransactionsStore = () => ({ insertNewTransaction });

    const wrapper = mount(TroopInventoryTabs, {
      global: {
        stubs: {
          Toolbar: { template: '<div><slot name="start" /></div>' },
          Button: true,
          SplitButton: {
            name: 'SplitButton',
            props: ['label', 'model'],
            template: '<button @click="$emit(\'click\')">{{ label }}</button>',
          },
          Popover: true,
          ClientOnly: true,
        },
      },
    });
    const splitButton = wrapper.findComponent({ name: 'SplitButton' });
    await splitButton.trigger('click');
    expect(getInventory).toHaveBeenCalledWith(true);
    expect(editTransaction).toHaveBeenLastCalledWith(
      {
        status: 'pending',
        type: 'C2T',
        auto_calculate_cookies: false,
        cookies: { ABC: 5, DEF: 0 },
        total_cookies: 5,
      },
      'troop',
    );

    const options = splitButton.props('model') as {
      label: string;
      command: () => void;
    }[];
    expect(options.map((option) => option.label)).toEqual([
      'Including Requests',
      'Including Booths',
    ]);
    options[0].command();
    expect(editTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({
        cookies: { ABC: 8, DEF: 0 },
        total_cookies: 8,
      }),
      'troop',
    );
    inventory[0].afterPendingIncludingBooths = -15;
    options[1].command();
    expect(editTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({
        cookies: { ABC: 15, DEF: 2 },
        total_cookies: 17,
      }),
      'troop',
    );
    expect(insertNewTransaction).not.toHaveBeenCalled();
  });
});
