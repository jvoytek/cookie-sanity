import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import BoothsCalendar from './BoothsCalendar.vue';
import BoothCalendarEvent from './BoothCalendarEvent.vue';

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
const Popover = {
  data: () => ({ visible: false }),
  methods: {
    toggle() {
      this.visible = !this.visible;
    },
  },
  template: '<div v-if="visible" class="popover"><slot /></div>',
};
const Badge = {
  props: ['severity'],
  template: '<span class="badge" :data-severity="severity"><slot /></span>',
};
const Checkbox = {
  props: ['modelValue'],
  emits: ['update:modelValue'],
  template:
    '<button class="projection" @click="$emit(\'update:modelValue\', !modelValue)">Projection</button>',
};

describe('BoothsCalendar', () => {
  const upsertBoothSale = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 31, 12));
    upsertBoothSale.mockClear();
    vi.stubGlobal('useBoothsStore', () => ({ upsertBoothSale }));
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
            inventory_type: 'troop',
            in_projections: false,
          },
          {
            id: 2,
            sale_date: '02/01/2026',
            location: 'Library',
            start_time: null,
            end_time: null,
            inventory_type: 'girl',
          },
          {
            id: 3,
            sale_date: '02/15/2026',
            location: 'Park',
            start_time: '1:00 PM',
            end_time: null,
          },
          {
            id: 4,
            sale_date: '01/31/2026',
            location: 'School',
            start_time: '2:00 PM',
            end_time: null,
            inventory_type: 'girl',
          },
        ] as never,
      },
      global: {
        stubs: {
          Button,
          SelectButton,
          BoothSaleActions: SaleActions,
          BoothCalendarEvent,
          Popover,
          Badge,
          Checkbox,
        },
      },
    });
  }

  it('displays sale details and shares the tab type with event actions', async () => {
    const wrapper = calendar('recorded');
    expect(wrapper.text()).toContain('January 2026');
    expect(wrapper.text()).toContain('Market');
    expect(wrapper.text()).toContain('9:00 AM – 11:00 AM');
    expect(wrapper.text()).not.toContain('Market recorded');
    await wrapper
      .findAll('button')
      .find((button) => button.text().includes('Market'))!
      .trigger('click');
    expect(wrapper.text()).toContain('Market recorded');
    expect(wrapper.text()).not.toContain('Park');
  });

  it('colors events like inventory badges and opens the selected event popover', async () => {
    const wrapper = calendar();
    const market = wrapper
      .findAll('button')
      .find((button) => button.text().includes('Market'))!;
    const school = wrapper
      .findAll('button')
      .find((button) => button.text().includes('School'))!;

    expect(market.element.parentElement?.getAttribute('data-severity')).toBe(
      'info',
    );
    expect(school.element.parentElement?.getAttribute('data-severity')).toBe(
      'secondary',
    );
    expect(wrapper.findAll('.popover')).toHaveLength(0);
    await school.trigger('click');
    expect(wrapper.get('.popover').text()).toContain('School upcoming');
    expect(wrapper.get('.popover').text()).toContain('Include in projections');
    expect(wrapper.get('.popover').text()).not.toContain('Market upcoming');
    await wrapper.get('.projection').trigger('click');
    expect(upsertBoothSale).toHaveBeenCalledWith(
      expect.objectContaining({ id: 4, in_projections: true }),
    );
    await school.trigger('click');
    expect(wrapper.findAll('.popover')).toHaveLength(0);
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
