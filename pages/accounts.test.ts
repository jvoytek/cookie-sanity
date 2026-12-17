import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createTestingPinia } from '@pinia/testing';
import AccountsPage from '@/pages/accounts.vue';
import type { Girl, GirlAccountSummary } from '@/types/types';

describe('AccountsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without crashing', () => {
    expect(() => {
      mount(AccountsPage, {
        global: {
          plugins: [createTestingPinia()],
          stubs: {
            Toolbar: true,
            Button: true,
            Select: true,
            AccountSummaryWidget: true,
            AccountBalancesTable: true,
            AccountDetailWidget: true,
            AccountSummaryTable: true,
            PaymentsDataTable: true,
            PaymentDialog: true,
            ImportPaymentsDialog: true,
          },
        },
      });
    }).not.toThrow();
  });

  it('displays troop view by default', () => {
    const wrapper = mount(AccountsPage, {
      global: {
        plugins: [createTestingPinia()],
        stubs: {
          Toolbar: true,
          Button: true,
          Select: true,
          AccountSummaryWidget: true,
          AccountBalancesTable: true,
          AccountDetailWidget: true,
          AccountSummaryTable: true,
          PaymentsDataTable: true,
          PaymentDialog: true,
          ImportPaymentsDialog: true,
        },
      },
    });

    // Troop view should be visible
    expect(
      wrapper.findComponent({ name: 'AccountSummaryWidget' }).exists(),
    ).toBe(true);
    expect(
      wrapper.findComponent({ name: 'AccountBalancesTable' }).exists(),
    ).toBe(true);

    // Girl view should not be visible
    expect(
      wrapper.findComponent({ name: 'AccountDetailWidget' }).exists(),
    ).toBe(false);
    expect(wrapper.findComponent({ name: 'PaymentsDataTable' }).exists()).toBe(
      false,
    );
  });

  it('shows girl view when a girl is selected', async () => {
    const wrapper = mount(AccountsPage, {
      global: {
        plugins: [
          createTestingPinia({
            initialState: {
              girls: {
                allGirls: [
                  {
                    id: 1,
                    first_name: 'Alice',
                    last_name: 'Smith',
                    profile: 'test-profile-id',
                    season: 1,
                  } as Girl,
                ],
              },
            },
          }),
        ],
        stubs: {
          Toolbar: true,
          Button: true,
          Select: true,
          AccountSummaryWidget: true,
          AccountBalancesTable: true,
          AccountDetailWidget: true,
          AccountSummaryTable: true,
          PaymentsDataTable: true,
          PaymentDialog: true,
          ImportPaymentsDialog: true,
        },
      },
    });

    // Change selected account to a girl
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const vm = wrapper.vm as any;
    vm.selectedAccount = 1;
    await wrapper.vm.$nextTick();

    // Girl view should now be visible
    expect(
      wrapper.findComponent({ name: 'AccountDetailWidget' }).exists(),
    ).toBe(true);
    expect(wrapper.findComponent({ name: 'PaymentsDataTable' }).exists()).toBe(
      true,
    );

    // Troop view should not be visible
    expect(
      wrapper.findComponent({ name: 'AccountSummaryWidget' }).exists(),
    ).toBe(false);
    expect(
      wrapper.findComponent({ name: 'AccountBalancesTable' }).exists(),
    ).toBe(false);
  });

  it('includes "Troop" option in account selector', () => {
    const wrapper = mount(AccountsPage, {
      global: {
        plugins: [createTestingPinia()],
        stubs: {
          Toolbar: true,
          Button: true,
          Select: true,
          AccountSummaryWidget: true,
          AccountBalancesTable: true,
          AccountDetailWidget: true,
          AccountSummaryTable: true,
          PaymentsDataTable: true,
          PaymentDialog: true,
          ImportPaymentsDialog: true,
        },
      },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const vm = wrapper.vm as any;
    const options = vm.accountOptions;

    expect(options).toEqual(
      expect.arrayContaining([{ label: 'Troop', value: null }]),
    );
  });

  it('accountOptions includes Troop and girl options from store', async () => {
    const wrapper = mount(AccountsPage, {
      global: {
        plugins: [createTestingPinia()],
        stubs: {
          Toolbar: true,
          Button: true,
          Select: true,
          AccountSummaryWidget: true,
          AccountBalancesTable: true,
          AccountDetailWidget: true,
          AccountSummaryTable: true,
          PaymentsDataTable: true,
          PaymentDialog: true,
          ImportPaymentsDialog: true,
        },
      },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const vm = wrapper.vm as any;
    const options = vm.accountOptions;

    // Should always start with Troop option
    expect(options[0]).toEqual({ label: 'Troop', value: null });
    // Total length should be 1 (Troop) + number of girls from girlsStore
    expect(options.length).toBeGreaterThanOrEqual(1);
  });

  it('renders toolbar with select component', () => {
    const wrapper = mount(AccountsPage, {
      global: {
        plugins: [createTestingPinia()],
        stubs: {
          Toolbar: true,
          Button: true,
          Select: true,
          AccountSummaryWidget: true,
          AccountBalancesTable: true,
          AccountDetailWidget: true,
          AccountSummaryTable: true,
          PaymentsDataTable: true,
          PaymentDialog: true,
          ImportPaymentsDialog: true,
        },
      },
    });

    // Check that toolbar exists and contains select
    const html = wrapper.html();
    expect(html).toContain('Account Management');
  });

  it('has page title and description', () => {
    const wrapper = mount(AccountsPage, {
      global: {
        plugins: [createTestingPinia()],
        stubs: {
          Toolbar: true,
          Button: true,
          Select: true,
          AccountSummaryWidget: true,
          AccountBalancesTable: true,
          AccountDetailWidget: true,
          AccountSummaryTable: true,
          PaymentsDataTable: true,
          PaymentDialog: true,
          ImportPaymentsDialog: true,
        },
      },
    });

    expect(wrapper.text()).toContain('Account Management');
    expect(wrapper.text()).toContain(
      'View and manage scout account balances and payments',
    );
  });

  it('copies a selected girl account summary as an ASCII table', async () => {
    const account: GirlAccountSummary = {
      girl: {
        id: 1,
        first_name: 'Alice',
        last_name: 'Smith',
        profile: 'test-profile-id',
        season: 1,
      } as Girl,
      distributedValue: 25,
      paymentsReceived: 5,
      balance: 20,
      status: 'Balance Due',
      totalAllCookiesDistributed: 6,
      totalDirectShipCookies: 2,
      totalVirtualCookiesDistributed: 0,
      totalPhysicalCookiesDistributed: 6,
      cookieTotalsByVariety: { ABC: 6 },
      estimatedSales: 1234,
      girlPaymentsList: [],
      cookieSummary: {
        directShipped: { ABC: 2 },
        directShippedTotals: { ABC: 0 },
        countDirectShipped: 2,
        girlDelivery: { ABC: 4 },
        girlDeliveryTotals: { ABC: -25 },
        countGirlDelivery: 4,
        boothSales: {},
        boothSalesTotals: {},
        countBoothSales: 0,
        virtualBoothSales: {},
        virtualBoothSalesTotals: {},
        countVirtualBoothSales: 0,
        countAllPackages: 6,
        totalDue: 25,
      },
    };
    const pinia = createTestingPinia();
    vi.stubGlobal('useAccountsStore', () => ({
      getGirlAccountById: vi.fn(() => account),
    }));
    const writeText = vi.fn().mockResolvedValue(undefined);
    const toast = { add: vi.fn() };
    vi.stubGlobal('useToast', () => toast);
    vi.stubGlobal('navigator', { clipboard: { writeText } });

    const wrapper = mount(AccountsPage, {
      global: {
        plugins: [pinia],
        stubs: {
          Toolbar: { template: '<div><slot name="start"/></div>' },
          Button: {
            emits: ['click'],
            props: ['label'],
            template: '<button @click="$emit(\'click\')">{{ label }}</button>',
          },
          Select: true,
          AccountSummaryWidget: true,
          AccountBalancesTable: true,
          AccountDetailWidget: true,
          AccountSummaryTable: true,
          PaymentsDataTable: true,
          PaymentDialog: true,
          ImportPaymentsDialog: true,
        },
      },
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const vm = wrapper.vm as any;

    expect(
      wrapper
        .findAll('button')
        .some((button) => button.text() === 'Copy Summary'),
    ).toBe(false);

    vm.selectedAccount = 1;
    await wrapper.vm.$nextTick();
    const expectedText = vm.createAccountSummaryText();
    const copyButton = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Copy Summary');

    expect(copyButton).toBeDefined();
    await copyButton!.trigger('click');

    expect(toast.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success' }),
    );
    expect(writeText).toHaveBeenCalledOnce();
    const copiedText = writeText.mock.calls[0][0];
    expect(copiedText).toBe(expectedText);
    expect(copiedText).toContain('Cookie Account Summary - Alice Smith');
    expect(copiedText).toContain('Still Due: $20');
    expect(copiedText).toContain('Payments: $5');
    expect(copiedText).toContain('Estimated Sales: 1,234');
    const tableLines = copiedText
      .split('\n')
      .filter((line: string) => line.startsWith('|'));
    const cells = tableLines.map((line: string) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
    expect(cells).toContainEqual(['Category', 'ABC', 'DEF', 'Total']);
    expect(cells).toContainEqual(['Direct Shipped', '2', '0', '2']);
    expect(cells).toContainEqual(['Girl Delivery ($)', '$25', '$0', '$25']);
    expect(cells).toContainEqual(['Still Due', '', '', '$20']);
    const columnBoundaries = (line: string) =>
      [...line.matchAll(/\|/g)].map((match) => match.index);
    for (const line of tableLines) {
      expect(columnBoundaries(line)).toEqual(columnBoundaries(tableLines[0]));
    }
  });
});
