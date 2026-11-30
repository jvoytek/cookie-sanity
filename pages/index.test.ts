import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { ref, nextTick, computed, onMounted } from 'vue';
import Index from './index.vue';

const isMobile = ref(true);
vi.stubGlobal('useDevice', () => ({ isMobile }));
vi.stubGlobal('computed', computed);
vi.stubGlobal('onMounted', onMounted);

const mountPage = () =>
  mount(Index, {
    global: {
      stubs: {
        DashboardQuickNumbers: true,
        LazyInventoryProjectionChart: {
          template: '<div data-test="chart" />',
        },
        PackagesDistributedChart: true,
        TroopInventoryChart: true,
        NextBoothSaleWidget: true,
      },
    },
  });

describe('dashboard projection chart', () => {
  it('does not mount the chart on small viewports', async () => {
    isMobile.value = true;
    const w = mountPage();
    await nextTick();
    expect(w.find('[data-test="chart"]').exists()).toBe(false);
  });

  it('mounts the chart on desktop viewports', async () => {
    isMobile.value = false;
    const w = mountPage();
    await nextTick();
    expect(w.find('[data-test="chart"]').exists()).toBe(true);
  });

  it('mounts and disposes the chart when resizing across the breakpoint', async () => {
    isMobile.value = true;
    const w = mountPage();
    await nextTick();
    expect(w.find('[data-test="chart"]').exists()).toBe(false);
    isMobile.value = false;
    await nextTick();
    expect(w.find('[data-test="chart"]').exists()).toBe(true);
    isMobile.value = true;
    await nextTick();
    expect(w.find('[data-test="chart"]').exists()).toBe(false);
  });
});
