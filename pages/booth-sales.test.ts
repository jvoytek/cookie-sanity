import { mount, flushPromises } from '@vue/test-utils';
import { ref, reactive } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import BoothSales from './booth-sales.vue';

function mountPage(published = false, seasonId: number | null = 42) {
  const season = seasonId
    ? { id: seasonId, publish_booth_sale_sign_ups: published }
    : null;
  const seasons = reactive({
    currentSeason: season,
    upsertSeason: vi.fn(),
    fetchSeasons: vi.fn(),
  });
  const notifications = { addError: vi.fn() };
  const toast = { add: vi.fn() };
  vi.stubGlobal('useSeasonsStore', () => seasons);
  vi.stubGlobal('useBoothsStore', () => ({
    upcomingBoothSales: [],
    pastBoothSales: [],
    recordedBoothSales: [],
    archivedBoothSales: [],
  }));
  vi.stubGlobal('useNotificationHelpers', () => notifications);
  vi.stubGlobal('useToast', () => toast);
  vi.stubGlobal(
    'useRequestURL',
    () => new URL('https://example.com/booth-sales'),
  );
  const wrapper = mount(BoothSales, {
    global: {
      stubs: {
        Toolbar: {
          template: '<div><slot name="start"/><slot name="end"/></div>',
        },
        ToggleSwitch: {
          props: ['modelValue', 'disabled'],
          emits: ['update:modelValue'],
          template:
            '<button data-test="publish" :disabled="disabled" @click="$emit(\'update:modelValue\', !modelValue)">toggle</button>',
        },
        Button: {
          props: ['label'],
          template: '<button @click="$emit(\'click\')">{{ label }}</button>',
        },
        Tabs: true,
        Tab: true,
        TabList: true,
        TabPanel: true,
        TabPanels: true,
        BoothsDataTable: true,
        BoothSaleDialog: true,
        BoothSaleDeleteDialog: true,
        BoothSaleRecordDialog: true,
        BoothSaleDistributeDialog: true,
        ImportBoothSalesDialog: true,
        NoCookiesOverlay: true,
      },
    },
  });
  return { wrapper, seasons, notifications, toast };
}

describe('booth sales publishing', () => {
  it.each([false, true])(
    'saves and refreshes when toggling from %s',
    async (published) => {
      const { wrapper, seasons } = mountPage(published);
      await wrapper.find('[data-test="publish"]').trigger('click');
      await flushPromises();
      expect(seasons.upsertSeason).toHaveBeenCalledWith({
        id: 42,
        publish_booth_sale_sign_ups: !published,
      });
      expect(seasons.fetchSeasons).toHaveBeenCalledOnce();
      wrapper.unmount();
    },
  );

  it('disables publishing when no season is selected', () => {
    const { wrapper } = mountPage(false, null);
    expect(
      wrapper.find('[data-test="publish"]').attributes('disabled'),
    ).toBeDefined();
    expect(wrapper.find('a').exists()).toBe(false);
    wrapper.unmount();
  });

  it('reports save errors and re-enables the toggle', async () => {
    const { wrapper, seasons, notifications } = mountPage();
    const error = new Error('save failed');
    seasons.upsertSeason.mockRejectedValueOnce(error);
    await wrapper.find('[data-test="publish"]').trigger('click');
    await flushPromises();
    expect(notifications.addError).toHaveBeenCalledWith(error);
    expect(
      wrapper.find('[data-test="publish"]').attributes('disabled'),
    ).toBeUndefined();
    wrapper.unmount();
  });

  it('shows and copies the published season link', async () => {
    const { wrapper, toast } = mountPage(true);
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(wrapper.find('a').attributes('href')).toBe(
      'https://example.com/booth-signups?season=42',
    );
    const copy = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Copy Link')!;
    await copy.trigger('click');
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith(
      'https://example.com/booth-signups?season=42',
    );
    expect(toast.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success' }),
    );
    wrapper.unmount();
  });

  it('reports clipboard failures', async () => {
    const { wrapper, toast } = mountPage(true);
    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error()) },
    });
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Copy Link')!
      .trigger('click');
    await flushPromises();
    expect(toast.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error' }),
    );
    wrapper.unmount();
  });
});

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
