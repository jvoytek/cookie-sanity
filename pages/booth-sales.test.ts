import { flushPromises, mount } from '@vue/test-utils';
import { reactive } from 'vue';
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
