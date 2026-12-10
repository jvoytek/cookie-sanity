import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import type { BoothSale } from '@/types/types';
import BoothsDataTable from './BoothsDataTable.vue';

describe('BoothsDataTable capacity', () => {
  it.each([
    [0, '0'],
    [3, '3'],
    [null, 'No limit'],
  ])('displays maximum sellers %s', (maximum, expected) => {
    vi.stubGlobal('useBoothsStore', () => ({}));
    vi.stubGlobal('useGirlsStore', () => ({ getGirlNamesByIdList: () => '' }));
    vi.stubGlobal('useFormatHelpers', () => ({ formatCurrency: () => '' }));
    const wrapper = mount(BoothsDataTable, {
      props: {
        type: 'upcoming',
        booths: [{ id: 1, max_sellers: maximum } as BoothSale],
      },
      global: {
        directives: { tooltip: {} },
        stubs: {
          Toolbar: true,
          Button: true,
          NuxtTime: true,
          Badge: true,
          Checkbox: true,
          NuxtLink: true,
          Menu: true,
          BoothSaleAddToCalendarButton: true,
          DataTable: { template: '<div><slot /></div>' },
          Column: {
            props: ['field', 'header'],
            template:
              '<div v-if="field === \'max_sellers\'">{{ header }}: <slot name="body" :data="{ max_sellers: ' +
              (maximum === null ? 'null' : maximum) +
              ' }" /></div>',
          },
        },
      },
    });
    expect(wrapper.text()).toContain(`Maximum Sellers: ${expected}`);
    wrapper.unmount();
  });
});
