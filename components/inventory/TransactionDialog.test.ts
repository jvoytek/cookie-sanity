import { describe, it, expect, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createTestingPinia } from '@pinia/testing';
import { defaultConfig, plugin } from '@formkit/vue';
import { reactive } from 'vue';
import TransactionDialog from '@/components/inventory/TransactionDialog.vue';

describe('TransactionDialog', () => {
  it('renders without crashing', () => {
    expect(() => {
      mount(TransactionDialog, {
        global: {
          plugins: [createTestingPinia()],
          stubs: {
            Dialog: true,
            FormKit: true,
            Button: true,
            InputText: true,
            InputNumber: true,
            Dropdown: true,
            Calendar: true,
            Textarea: true,
            CookieList: true,
          },
        },
      });
    }).not.toThrow();
  });

  it('mounts successfully', () => {
    const wrapper = mount(TransactionDialog, {
      global: {
        plugins: [createTestingPinia()],
        stubs: {
          Dialog: true,
          FormKit: true,
          Button: true,
          InputText: true,
          InputNumber: true,
          Dropdown: true,
          Calendar: true,
          Textarea: true,
          CookieList: true,
        },
      },
    });

    expect(wrapper.exists()).toBe(true);
  });

  it.each(['C2T', 'T2G', 'T2T', 'G2G'])(
    'rounds and keeps cookie quantities editable for %s transactions',
    async (type) => {
      const store = reactive({
        editTransactionDialogVisible: true,
        activeTransaction: {
          type,
          auto_calculate_cookies: true,
          cookies: { A: 1, B: 12, C: 13, D: 0, E: -13, F: null },
        },
        transactionDialogFormSchema: {
          value: [
            {
              $formkit: 'checkbox',
              name: 'auto_calculate_cookies',
              id: 'auto_calculate_cookies',
            },
            {
              $formkit: 'group',
              name: 'cookies',
              disabled: "$get('auto_calculate_cookies').value === true",
              children: ['A', 'B', 'C', 'D', 'E', 'F'].map((name) => ({
                $formkit: 'number',
                name,
                id: `cookie-${name}`,
              })),
            },
          ],
        },
      });
      const saveTransaction = vi.fn();
      vi.stubGlobal('useTransactionsStore', () => store);
      vi.stubGlobal('useTransactionHelpers', () => ({
        saveTransaction,
        hideDialog: vi.fn(),
        cancelEditTransaction: vi.fn(),
      }));

      const wrapper = mount(TransactionDialog, {
        attachTo: document.body,
        global: {
          plugins: [[plugin, defaultConfig()]],
          stubs: {
            Dialog: { template: '<div><slot /><slot name="footer" /></div>' },
            Button: {
              props: ['label'],
              template: '<button type="button">{{ label }}</button>',
            },
          },
        },
      });
      await flushPromises();
      const buttons = wrapper.findAll('button');
      await buttons
        .find((button) => button.text() === 'Round up to full cases')!
        .trigger('click');
      await new Promise((resolve) => setTimeout(resolve, 50));
      await flushPromises();

      expect(store.activeTransaction.auto_calculate_cookies).toBe(false);
      expect(store.activeTransaction.cookies).toEqual({
        A: 12,
        B: 12,
        C: 24,
        D: 0,
        E: -24,
        F: null,
      });
      await wrapper.find('#cookie-A').setValue('7');
      await new Promise((resolve) => setTimeout(resolve, 50));
      await buttons
        .find((button) => button.text() === 'Save')!
        .trigger('click');
      await flushPromises();
      expect(store.activeTransaction.cookies.A).toBe('7');
      expect(saveTransaction).toHaveBeenCalledOnce();
      wrapper.unmount();
    },
  );
});
