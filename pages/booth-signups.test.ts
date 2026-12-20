import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { reactive } from 'vue';
import BoothSignups from './booth-signups.vue';

const route = reactive<{ query: { season?: string | string[] } }>({
  query: { season: '7' },
});
const rpc = vi.fn();
const wrappers: ReturnType<typeof mount>[] = [];
const stubs = {
  Select: {
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
    template:
      '<select :value="modelValue" @change="$emit(\'update:modelValue\', Number($event.target.value))"><option v-for="option in options" :key="option.id" :value="option.id">{{ option.name }}</option></select>',
  },
  DataView: {
    props: ['value'],
    template:
      '<slot v-if="value.length" name="list" :items="value" /><slot v-else name="empty" />',
  },
  BoothSaleListItem: {
    props: [
      'location',
      'scouts_attending',
      'scouts_attending_ids',
      'max_sellers',
    ],
    template:
      '<div><div>{{ location }}</div><div>Signed Up: {{ scouts_attending }} ({{ max_sellers === null ? "Unlimited" : Math.max(0, max_sellers - scouts_attending_ids.length) }} spot(s) remaining)</div></div>',
  },
  Dialog: {
    props: ['visible', 'header'],
    template:
      '<div v-if="visible" role="dialog"><h2>{{ header }}</h2><slot /><slot name="footer" /></div>',
  },
  Button: {
    inheritAttrs: true,
    props: ['label'],
    emits: ['click'],
    template:
      '<button v-bind="$attrs" @click="$emit(\'click\', $event)">{{ label }}</button>',
  },
};

const signupData = () => ({
  sellers: [
    { id: 1, first_name: 'Alice', preferred_name: 'Al', last_initial: 'S' },
    { id: 2, first_name: 'Alice', preferred_name: null, last_initial: 'J' },
  ],
  booths: [
    {
      id: 10,
      location: 'Market',
      sale_date: '2026-03-01',
      start_time: '10:00:00',
      end_time: '12:00:00',
      scouts_attending: [2],
      max_sellers: 2,
    },
    {
      id: 11,
      location: 'Library',
      sale_date: '2026-03-02',
      start_time: null,
      end_time: null,
      scouts_attending: [1],
      max_sellers: 1,
    },
    {
      id: 12,
      location: 'Park',
      sale_date: '2026-03-03',
      start_time: null,
      end_time: null,
      scouts_attending: [],
      max_sellers: null,
    },
  ],
});

vi.stubGlobal('definePageMeta', vi.fn());
vi.stubGlobal('useRoute', () => route);
vi.stubGlobal('useSupabaseClient', () => ({ rpc }));
vi.stubGlobal('useFormatHelpers', () => ({
  formatDate: (value: string) => value,
  formatDateDayOfWeek: (value: string) => `Day ${value}`,
  formatTime: (value: string) => value,
}));

async function openPage() {
  const wrapper = mount(BoothSignups, { global: { stubs } });
  wrappers.push(wrapper);
  await flushPromises();
  return wrapper;
}

async function selectGirl(wrapper: ReturnType<typeof mount>, id: number) {
  await wrapper.get('select').setValue(String(id));
}

describe('public booth signups', () => {
  beforeEach(() => {
    route.query.season = '7';
    rpc.mockReset();
    rpc.mockResolvedValue({ data: signupData(), error: null });
  });
  afterEach(() => {
    wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  });

  it('loads public data and shows attendance, capacity and existing signups', async () => {
    const wrapper = await openPage();
    expect(rpc).toHaveBeenCalledWith('get_public_booth_signup', {
      p_season: 7,
    });
    await selectGirl(wrapper, 1);
    const booths = wrapper.findAll('[data-testid="booth-option"]');
    expect(wrapper.get('select').text()).toContain('Al S.');
    expect(wrapper.get('select').text()).toContain('Alice J.');
    expect(booths[0].text()).toContain('Signed Up: Alice J.');
    expect(booths[1].text()).toContain('Signed Up: Al S.');
    expect(booths[0].text()).toContain('1 spot(s) remaining');
    expect(booths[0].find('input').exists()).toBe(true);
    expect(booths[1].text()).toContain('already signed up');
    expect(booths[1].find('input').exists()).toBe(false);
    expect(booths[2].text()).toContain('Unlimited spot(s) remaining');
    await selectGirl(wrapper, 2);
    expect(booths[0].text()).toContain('already signed up');
    expect(booths[1].text()).toContain('Full');
    expect(booths[1].find('input').exists()).toBe(false);
  });

  it('saves only new selections and reloads the latest signups', async () => {
    const updated = signupData();
    updated.booths[0].scouts_attending.push(1);
    rpc
      .mockResolvedValueOnce({ data: signupData(), error: null })
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({ data: updated, error: null });
    const wrapper = await openPage();
    await selectGirl(wrapper, 1);
    await wrapper
      .findAll('[data-testid="booth-option"]')[0]
      .get('input')
      .setValue(true);
    await wrapper.get('[data-testid="save-signups"]').trigger('click');
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Confirm booth signups');
    expect(wrapper.text()).toContain('Market');
    expect(wrapper.text()).toContain('Day 2026-03-01');
    expect(wrapper.text()).toContain(
      'Once confirmed, signups cannot be undone',
    );
    await wrapper.get('[data-testid="confirm-signups"]').trigger('click');
    await flushPromises();
    expect(rpc).toHaveBeenNthCalledWith(2, 'save_public_booth_signups', {
      p_season: 7,
      p_seller: 1,
      p_booth_ids: [10],
    });
    expect(rpc).toHaveBeenCalledTimes(3);
    expect(wrapper.findAll('[data-testid="booth-option"]')[0].text()).toContain(
      'already signed up',
    );
    expect(wrapper.text()).toContain('Signups saved.');
    expect(
      wrapper.get('[data-testid="save-signups"]').attributes('disabled'),
    ).toBeDefined();
  });

  it('lets users cancel confirmation without saving or clearing selections', async () => {
    const wrapper = await openPage();
    await selectGirl(wrapper, 1);
    await wrapper
      .findAll('[data-testid="booth-option"]')[0]
      .get('input')
      .setValue(true);
    await wrapper.get('[data-testid="save-signups"]').trigger('click');
    expect(rpc).toHaveBeenCalledTimes(1);
    await wrapper.get('[data-testid="cancel-signups"]').trigger('click');
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(
      wrapper.findAll('[data-testid="booth-option"]')[0].get('input').element
        .checked,
    ).toBe(true);
    expect(wrapper.text()).not.toContain('Confirm booth signups');
  });

  it('refreshes availability after a save fails and reports the error', async () => {
    const updated = signupData();
    updated.booths[0].scouts_attending.push(3);
    rpc
      .mockResolvedValueOnce({ data: signupData(), error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'full' } })
      .mockResolvedValueOnce({ data: updated, error: null });
    const wrapper = await openPage();
    await selectGirl(wrapper, 1);
    await wrapper
      .findAll('[data-testid="booth-option"]')[0]
      .get('input')
      .setValue(true);
    await wrapper.get('[data-testid="save-signups"]').trigger('click');
    await wrapper.get('[data-testid="confirm-signups"]').trigger('click');
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain('may have filled');
    expect(wrapper.findAll('[data-testid="booth-option"]')[0].text()).toContain(
      'Full',
    );
    expect(
      wrapper.findAll('[data-testid="booth-option"]')[0].find('input').exists(),
    ).toBe(false);
    expect(
      wrapper.get('[data-testid="save-signups"]').attributes('disabled'),
    ).toBeDefined();
  });

  it('clears selections when switching girls', async () => {
    const wrapper = await openPage();
    await selectGirl(wrapper, 1);
    await wrapper
      .findAll('[data-testid="booth-option"]')[2]
      .get('input')
      .setValue(true);
    await selectGirl(wrapper, 2);
    expect(
      wrapper.findAll('[data-testid="booth-option"]')[2].get('input').element
        .checked,
    ).toBe(false);
    expect(
      wrapper.get('[data-testid="save-signups"]').attributes('disabled'),
    ).toBeDefined();
  });

  it.each([
    undefined,
    '',
    '0',
    '-1',
    '1.5',
    '12abc',
    ['1', '2'],
    '9007199254740992',
  ])('does not query for invalid season %s', async (season) => {
    route.query.season = season;
    const wrapper = await openPage();
    expect(wrapper.text()).toContain('valid season link');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('handles unpublished signups and malformed responses', async () => {
    rpc.mockResolvedValueOnce({
      data: null,
      error: { code: 'P0001', message: 'Booth signups are not published' },
    });
    const wrapper = await openPage();
    expect(wrapper.text()).toContain('not available for this season');
    rpc.mockResolvedValueOnce({
      data: { sellers: [], booths: [{}] },
      error: null,
    });
    route.query.season = '8';
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain('Unable to load');
  });

  it('ignores a response for an outdated season', async () => {
    let resolveFirst!: (result: unknown) => void;
    rpc
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockResolvedValueOnce({ data: null, error: null });
    const wrapper = mount(BoothSignups);
    wrappers.push(wrapper);
    route.query.season = '8';
    await flushPromises();
    resolveFirst({ data: signupData(), error: null });
    await flushPromises();
    expect(wrapper.text()).toContain('not available for this season');
    expect(wrapper.find('select').exists()).toBe(false);
  });
});
