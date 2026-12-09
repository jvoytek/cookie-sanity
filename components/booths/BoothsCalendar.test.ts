import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import BoothsCalendar from './BoothsCalendar.vue';

const Button = {
  props: ['label', 'ariaLabel'],
  emits: ['click'],
  template:
    '<button :aria-label="ariaLabel" @click="$emit(\'click\', $event)">{{ label }}</button>',
};
const SelectButton = {
  props: ['modelValue', 'options'],
  template:
    '<div><button v-for="option in options" :key="option" @click="$emit(\'update:modelValue\', option)">{{ option }}</button></div>',
};
const SaleActions = {
  props: ['sale', 'type'],
  template: '<div class="sale-actions">{{ sale.location }} {{ type }}</div>',
};

describe('BoothsCalendar', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 31, 12));
    vi.stubGlobal('useBoothsStore', () => ({ upsertBoothSale: vi.fn() }));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function calendar(type = 'upcoming') {
    return mount(BoothsCalendar, {
      props: {
        type,
        booths: [
          {
            id: 1,
            sale_date: '01/31/2026',
            location: 'Market',
            start_time: '9:00 AM',
            end_time: '11:00 AM',
          },
          {
            id: 2,
            sale_date: '02/01/2026',
            location: 'Library',
            start_time: null,
            end_time: null,
          },
          {
            id: 3,
            sale_date: '02/15/2026',
            location: 'Park',
            start_time: '1:00 PM',
            end_time: null,
          },
        ] as never,
      },
      global: {
        stubs: {
          Button,
          SelectButton,
          BoothSaleActions: SaleActions,
          Checkbox: true,
        },
      },
    });
  }

  it('displays sale details and shares the tab type with event actions', () => {
    const wrapper = calendar('recorded');
    expect(wrapper.text()).toContain('January 2026');
    expect(wrapper.text()).toContain('Market');
    expect(wrapper.text()).toContain('9:00 AM – 11:00 AM');
    expect(wrapper.text()).toContain('Market recorded');
    expect(wrapper.text()).not.toContain('Park');
  });

  it('navigates months without skipping February from the end of January', async () => {
    const wrapper = calendar();
    await wrapper.get('[aria-label="Next period"]').trigger('click');
    expect(wrapper.text()).toContain('February 2026');
    expect(wrapper.text()).toContain('Park');
    expect(wrapper.text()).toContain('Time not set');
    await wrapper.get('[aria-label="Previous period"]').trigger('click');
    expect(wrapper.text()).toContain('January 2026');
  });

  it('switches to a week and navigates across the month boundary', async () => {
    const wrapper = calendar();
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Week')!
      .trigger('click');
    expect(wrapper.text()).toContain('Jan 25, 2026 – Jan 31, 2026');
    expect(wrapper.text()).not.toContain('Library');
    await wrapper.get('[aria-label="Next period"]').trigger('click');
    expect(wrapper.text()).toContain('Feb 1, 2026 – Feb 7, 2026');
    expect(wrapper.text()).toContain('Library');
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Today')!
      .trigger('click');
    expect(wrapper.text()).toContain('Market');
  });
});
