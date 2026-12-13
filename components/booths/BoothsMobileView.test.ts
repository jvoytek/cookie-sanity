import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { useFormatHelpers } from '@/composables/useFormatHelpers';
import BoothsMobileView from './BoothsMobileView.vue';

const sales = [
  {
    id: 1,
    location: 'Market',
    sale_date: '01/02/2027',
    start_time: '1:00 PM',
    status: 'committed',
    in_projections: true,
    scouts_attending: ['a'],
    expected_sales: 20,
  },
  {
    id: 2,
    location: 'Library',
    sale_date: '12/31/2026',
    start_time: '9:00 AM',
    status: null,
    in_projections: false,
    scouts_attending: ['b'],
    expected_sales: 100,
  },
];

function render(type = 'upcoming') {
  const store = { upsertBoothSale: vi.fn() };
  vi.stubGlobal('useBoothsStore', () => store);
  vi.stubGlobal('useGirlsStore', () => ({
    getGirlNamesByIdList: (ids: string[]) =>
      ids.includes('a') ? 'Alice' : 'Bella',
  }));
  vi.stubGlobal('useFormatHelpers', useFormatHelpers);
  const wrapper = mount(BoothsMobileView, {
    props: { booths: sales as never, type: type as never },
    global: {
      stubs: {
        Button: {
          template: '<button @click="$emit(\'click\')"><slot /></button>',
        },
        DataView: {
          props: ['value'],
          template:
            '<div><slot v-if="value.length" name="list" :items="value" /><slot v-else name="empty" /></div>',
        },
        Dialog: { template: '<div><slot /></div>' },
        Select: {
          props: ['modelValue', 'options'],
          template:
            '<select :value="modelValue" @change="$emit(\'update:modelValue\', options[$event.target.selectedIndex].value)"><option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option></select>',
        },
        InputText: {
          props: ['modelValue'],
          template:
            '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
        },
        Checkbox: {
          props: ['modelValue'],
          template:
            '<input type="checkbox" :checked="modelValue" @change="$emit(\'update:modelValue\', $event.target.checked); $emit(\'change\')" />',
        },
        NuxtTime: {
          props: ['datetime'],
          template: '<time>{{ datetime }}</time>',
        },
        BoothSaleActions: {
          props: ['sale', 'type'],
          template:
            '<div class="sale-action">{{ sale.location }} {{ type }}</div>',
        },
      },
    },
  });
  return { wrapper, store };
}

describe('BoothsMobileView', () => {
  it('sorts dates, times and numeric values correctly without mutating the source', async () => {
    const { wrapper } = render();
    const locations = () =>
      wrapper.findAll('.sale-action').map((item) => item.text());
    expect(locations()).toEqual(['Library upcoming', 'Market upcoming']);
    await wrapper.get('#booth-sort-field').setValue('start_time');
    expect(locations()).toEqual(['Library upcoming', 'Market upcoming']);
    await wrapper.get('#booth-sort-field').setValue('expected_sales');
    expect(locations()).toEqual(['Market upcoming', 'Library upcoming']);
    await wrapper.get('#booth-sort-order').setValue('-1');
    expect(locations()).toEqual(['Library upcoming', 'Market upcoming']);
    expect(sales.map((sale) => sale.id)).toEqual([1, 2]);
  });

  it('filters by displayed scout and commitment values and retains individual actions', async () => {
    const { wrapper } = render();
    await wrapper.get('#booth-filter-field').setValue('scouts_attending');
    await wrapper.get('#booth-filter-text').setValue('alice');
    expect(wrapper.findAll('.sale-action').map((item) => item.text())).toEqual([
      'Market upcoming',
    ]);
    await wrapper.get('#booth-filter-field').setValue('committed');
    await wrapper.get('#booth-filter-text').setValue('no');
    expect(wrapper.findAll('.sale-action').map((item) => item.text())).toEqual([
      'Library upcoming',
    ]);
    await wrapper.get('#booth-filter-text').setValue('missing');
    expect(wrapper.text()).toContain('No booth sales found.');
  });

  it('persists projection changes and shows recorded-only fields', async () => {
    const { wrapper, store } = render();
    await wrapper.find('input[type="checkbox"]').setValue(true);
    expect(store.upsertBoothSale).toHaveBeenCalledWith(
      expect.objectContaining({ id: 2, in_projections: true }),
    );
    const recorded = render('recorded').wrapper;
    expect(recorded.text()).toContain('Credit Receipts:');
    expect(recorded.find('input[type="checkbox"]').exists()).toBe(false);
    expect(recorded.get('#booth-sort-field').text()).toContain('Packages Sold');
  });
});
