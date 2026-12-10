import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import BoothSales from './booth-sales.vue';

describe('booth sales view selection', () => {
  it('uses the same selected view for every tab', async () => {
    vi.stubGlobal('useBoothsStore', () => ({
      upcomingBoothSales: [{ id: 1 }],
      pastBoothSales: [{ id: 2 }],
      recordedBoothSales: [{ id: 3 }],
      archivedBoothSales: [{ id: 4 }],
    }));
    const wrapper = mount(BoothSales, {
      global: {
        stubs: {
          Toolbar: {
            template: '<div><slot name="start" /><slot name="end" /></div>',
          },
          Tabs: { template: '<div><slot /></div>' },
          TabList: { template: '<div><slot /></div>' },
          Tab: { template: '<div><slot /></div>' },
          TabPanels: { template: '<div><slot /></div>' },
          TabPanel: { template: '<div><slot /></div>' },
          SelectButton: {
            props: ['modelValue'],
            template:
              "<button @click=\"$emit('update:modelValue', 'Calendar')\">{{ modelValue }}</button>",
          },
          BoothsDataTable: {
            props: ['type'],
            template: '<div class="list">{{ type }}</div>',
          },
          BoothsCalendar: {
            props: ['type'],
            template: '<div class="calendar">{{ type }}</div>',
          },
          Button: true,
          BoothSaleDialog: true,
          BoothSaleDeleteDialog: true,
          BoothSaleRecordDialog: true,
          BoothSaleDistributeDialog: true,
          ImportBoothSalesDialog: true,
          NoCookiesOverlay: true,
        },
      },
    });

    expect(wrapper.findAll('.list').map((item) => item.text())).toEqual([
      'upcoming',
      'past',
      'recorded',
      'archived',
    ]);
    await wrapper.get('button').trigger('click');
    expect(wrapper.findAll('.list')).toHaveLength(0);
    expect(wrapper.findAll('.calendar').map((item) => item.text())).toEqual([
      'upcoming',
      'past',
      'recorded',
      'archived',
    ]);
  });
});
