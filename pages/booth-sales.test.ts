import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import BoothSales from './booth-sales.vue';

describe('booth sales view selection', () => {
  it('uses the same selected view for every tab', async () => {
    vi.stubGlobal('useDevice', () => ({ isMobile: ref(false) }));
    vi.stubGlobal('useBoothsStore', () => ({
      upcomingBoothSales: [{ id: 1 }],
      pastBoothSales: [{ id: 2 }],
      recordedBoothSales: [{ id: 3 }],
      archivedBoothSales: [{ id: 4 }],
    }));
    const wrapper = mount(BoothSales, {
      global: {
        stubs: {
          ClientOnly: { template: '<div><slot /></div>' },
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

  it('shows all mobile categories and keeps new sale available', async () => {
    const store = {
      upcomingBoothSales: [{ id: 1 }],
      pastBoothSales: [],
      recordedBoothSales: [],
      archivedBoothSales: [],
      setActiveBoothSale: vi.fn(),
      boothDialogVisible: false,
    };
    vi.stubGlobal('useBoothsStore', () => store);
    vi.stubGlobal('useDevice', () => ({ isMobile: ref(true) }));
    const wrapper = mount(BoothSales, {
      global: {
        stubs: {
          ClientOnly: { template: '<div><slot /></div>' },
          Button: {
            props: ['label'],
            template: '<button @click="$emit(\'click\')">{{ label }}</button>',
          },
          Accordion: { template: '<div><slot /></div>' },
          AccordionPanel: { template: '<div><slot /></div>' },
          AccordionHeader: { template: '<div><slot /></div>' },
          AccordionContent: { template: '<div><slot /></div>' },
          BoothsMobileView: {
            props: ['type', 'booths'],
            template:
              '<div class="mobile-view">{{ type }}:{{ booths.length }}</div>',
          },
          Toolbar: true,
          Tabs: true,
          BoothSaleDialog: true,
          BoothSaleDeleteDialog: true,
          BoothSaleRecordDialog: true,
          BoothSaleDistributeDialog: true,
          ImportBoothSalesDialog: true,
          NoCookiesOverlay: true,
        },
      },
    });
    expect(wrapper.findAll('.mobile-view').map((item) => item.text())).toEqual([
      'upcoming:1',
      'past:0',
      'recorded:0',
      'archived:0',
    ]);
    expect(wrapper.find('toolbar-stub').exists()).toBe(false);
    expect(wrapper.find('tabs-stub').exists()).toBe(false);
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'New Booth Sale')!
      .trigger('click');
    expect(store.setActiveBoothSale).toHaveBeenCalledWith(null);
    expect(store.boothDialogVisible).toBe(true);
  });
});
