import { getNode } from '@formkit/core';
import { text } from '@formkit/inputs';
import { defaultConfig, plugin } from '@formkit/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { reactive } from 'vue';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { useFormatHelpers } from '@/composables/useFormatHelpers';
import BoothSaleDialog from './BoothSaleDialog.vue';

function mountDialog(id?: number) {
  const store = reactive({
    boothDialogVisible: true,
    activeBoothSale: {
      id,
      sale_date: '01/15/2026',
      start_time: '2:00 PM',
      end_time: '11:00 AM',
      location: 'Store',
      inventory_type: 'troop',
      expected_sales: 10,
      auto_calculate_predicted_cookies: true,
      predicted_cookies: {},
    },
    insertBoothSale: vi.fn(),
    upsertBoothSale: vi.fn(),
    setActiveBoothSale: vi.fn(),
    resetActiveBoothSale: vi.fn(),
  });
  vi.stubGlobal('useBoothsStore', () => store);
  vi.stubGlobal('useCookiesStore', () => ({
    customCookieValidationRules: {},
    cookieFormFieldsForBoothSales: [],
  }));
  vi.stubGlobal('useGirlsStore', () => ({ girlOptions: [] }));
  vi.stubGlobal('useFormatHelpers', useFormatHelpers);

  const wrapper = mount(BoothSaleDialog, {
    attachTo: document.body,
    global: {
      plugins: [
        [
          plugin,
          defaultConfig({
            inputs: {
              primeDatePicker: text,
              primeInputText: text,
              primeMultiSelect: text,
              primeSelect: text,
              primeTextarea: text,
              primeToggleSwitch: text,
              primeInputNumber: text,
            },
          }),
        ],
      ],
      stubs: {
        Dialog: { template: '<div><slot /><slot name="footer" /></div>' },
        Button: {
          props: ['label'],
          template: '<button type="button">{{ label }}</button>',
        },
      },
    },
  });
  onTestFinished(() => wrapper.unmount());
  const save = () =>
    wrapper.findAll('button').find((button) => button.text() === 'Save')!;
  return { wrapper, store, save };
}

describe('BoothSaleDialog time validation', () => {
  it.each([undefined, 123])(
    'blocks saving an inverted range and clears both errors when corrected (id: %s)',
    async (id) => {
      const { wrapper, store, save } = mountDialog(id);
      await flushPromises();
      await save().trigger('click');
      await vi.waitFor(() => {
        expect(
          wrapper.text().match(/Start time must not be after end time\./g),
        ).toHaveLength(2);
      });

      expect(store.insertBoothSale).not.toHaveBeenCalled();
      expect(store.upsertBoothSale).not.toHaveBeenCalled();
      expect(store.boothDialogVisible).toBe(true);

      const start = getNode('booth-form')!.at('start_time')!;
      await start.input('9:00 AM');
      await vi.waitFor(() =>
        expect(wrapper.text()).not.toContain(
          'Start time must not be after end time.',
        ),
      );
      await save().trigger('click');
      await vi.waitFor(() =>
        expect(
          id ? store.upsertBoothSale : store.insertBoothSale,
        ).toHaveBeenCalledOnce(),
      );
    },
  );

  it('revalidates both fields when the end time changes', async () => {
    const { wrapper, save } = mountDialog();
    await flushPromises();
    await save().trigger('click');
    await vi.waitFor(() =>
      expect(
        wrapper.text().match(/Start time must not be after end time\./g),
      ).toHaveLength(2),
    );
    const end = getNode('booth-form')!.at('end_time')!;
    await end.input('3:00 PM');
    await vi.waitFor(() =>
      expect(wrapper.text()).not.toContain(
        'Start time must not be after end time.',
      ),
    );
  });

  it.each([
    ['12:00 AM', '12:00 PM'],
    ['11:59 AM', '12:00 PM'],
    ['12:00 PM', '1:00pm'],
    ['9:00am', '09:00 AM'],
  ])('allows valid range %s to %s', async (startTime, endTime) => {
    const { store, save } = mountDialog();
    await flushPromises();
    const form = getNode('booth-form')!;
    await form.at('start_time')!.input(startTime);
    await form.at('end_time')!.input(endTime);
    await save().trigger('click');
    await vi.waitFor(() =>
      expect(store.insertBoothSale).toHaveBeenCalledOnce(),
    );
  });

  it('retains the format validation for malformed times', async () => {
    const { wrapper, store, save } = mountDialog();
    await flushPromises();
    await getNode('booth-form')!.at('end_time')!.input('25:00');
    await save().trigger('click');
    await vi.waitFor(() =>
      expect(wrapper.text()).toContain(
        'Please enter time in 12-hour format (e.g., 9:00 AM)',
      ),
    );
    expect(store.insertBoothSale).not.toHaveBeenCalled();
  });
});

describe('BoothSaleDialog seller capacity', () => {
  async function prepareDialog(id?: number) {
    const dialog = mountDialog(id);
    await flushPromises();
    const form = getNode('booth-form')!;
    await form.at('start_time')!.input('9:00 AM');
    return { ...dialog, form };
  }

  it.each([undefined, 123])(
    'revalidates when scouts change or the maximum is lowered (id: %s)',
    async (id) => {
      const { wrapper, store, save, form } = await prepareDialog(id);
      const maximum = form.at('max_sellers')!;
      const scouts = form.at('scouts_attending')!;
      await maximum.input(2);
      await scouts.input([1, 2]);
      await maximum.input(1);
      await save().trigger('click');
      await vi.waitFor(() =>
        expect(wrapper.text()).toContain(
          'Maximum sellers must be at least the number of scouts attending.',
        ),
      );
      expect(store.insertBoothSale).not.toHaveBeenCalled();
      expect(store.upsertBoothSale).not.toHaveBeenCalled();
      expect(store.boothDialogVisible).toBe(true);
      await scouts.input([1]);
      await vi.waitFor(() =>
        expect(wrapper.text()).not.toContain(
          'Maximum sellers must be at least the number of scouts attending.',
        ),
      );
      await scouts.input([1, 2]);
      await save().trigger('click');
      await vi.waitFor(() =>
        expect(wrapper.text()).toContain(
          'Maximum sellers must be at least the number of scouts attending.',
        ),
      );
      await maximum.input(2);
      await save().trigger('click');
      await vi.waitFor(() =>
        expect(
          id ? store.upsertBoothSale : store.insertBoothSale,
        ).toHaveBeenCalledOnce(),
      );
    },
  );

  it.each([-1, 1.5])('rejects invalid maximum %s', async (value) => {
    const { store, save, form } = await prepareDialog();
    await form.at('max_sellers')!.input(value);
    await save().trigger('click');
    await flushPromises();
    expect(store.insertBoothSale).not.toHaveBeenCalled();
  });

  it.each([null, 0])(
    'allows a maximum of %s with no selected scouts',
    async (value) => {
      const { store, save, form } = await prepareDialog();
      await form.at('max_sellers')!.input(value);
      await save().trigger('click');
      await vi.waitFor(() =>
        expect(store.insertBoothSale).toHaveBeenCalledOnce(),
      );
      expect(store.insertBoothSale.mock.calls[0][0].max_sellers).toBe(value);
    },
  );

  it('allows unlimited sellers when maximum is blank', async () => {
    const { store, save, form } = await prepareDialog();
    await form.at('scouts_attending')!.input([1, 2]);
    await form.at('max_sellers')!.input('');
    await save().trigger('click');
    await vi.waitFor(() =>
      expect(store.insertBoothSale).toHaveBeenCalledOnce(),
    );
    expect(store.insertBoothSale.mock.calls[0][0].max_sellers).toBeNull();
  });

  it('guards the save handler even if form validation is bypassed', async () => {
    const { wrapper, store } = await prepareDialog();
    Object.assign(store.activeBoothSale, {
      max_sellers: 1,
      scouts_attending: [1, 2],
    });
    await (
      wrapper.vm as unknown as { saveBoothSale: () => Promise<void> }
    ).saveBoothSale();
    expect(store.insertBoothSale).not.toHaveBeenCalled();
    expect(store.boothDialogVisible).toBe(true);
    expect(wrapper.text()).toContain(
      'Maximum sellers must be a nonnegative integer and at least the number of scouts attending.',
    );
  });
});
