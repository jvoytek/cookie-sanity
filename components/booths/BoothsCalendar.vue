<script setup lang="ts">
  import {
    addDays,
    addMonths,
    eachDayOfInterval,
    endOfMonth,
    endOfWeek,
    format,
    isSameMonth,
    parse,
    startOfMonth,
    startOfWeek,
  } from 'date-fns';
  import type { BoothSale } from '@/types/types';

  const props = defineProps<{
    booths: BoothSale[];
    type: 'upcoming' | 'past' | 'recorded' | 'archived';
  }>();

  const boothsStore = useBoothsStore();
  const currentDate = ref(new Date());
  const period = ref('Month');
  const periodOptions = ['Week', 'Month'];

  const days = computed(() => {
    const start =
      period.value === 'Month'
        ? startOfMonth(currentDate.value)
        : currentDate.value;
    const end =
      period.value === 'Month'
        ? endOfMonth(currentDate.value)
        : currentDate.value;
    return eachDayOfInterval({
      start: startOfWeek(start),
      end: endOfWeek(end),
    });
  });

  const title = computed(() =>
    period.value === 'Month'
      ? format(currentDate.value, 'MMMM yyyy')
      : `${format(days.value[0], 'MMM d, yyyy')} – ${format(days.value[6], 'MMM d, yyyy')}`,
  );

  const salesByDate = computed(() => {
    const grouped: Record<string, BoothSale[]> = {};
    for (const sale of props.booths) {
      const date = parse(sale.sale_date, 'MM/dd/yyyy', new Date());
      if (isNaN(date.getTime())) continue;
      const key = format(date, 'yyyy-MM-dd');
      (grouped[key] ||= []).push(sale);
    }
    return grouped;
  });

  function move(direction: number) {
    currentDate.value =
      period.value === 'Month'
        ? addMonths(startOfMonth(currentDate.value), direction)
        : addDays(currentDate.value, direction * 7);
  }
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 mb-4">
    <Button
      icon="pi pi-chevron-left"
      outlined
      severity="secondary"
      aria-label="Previous period"
      @click="move(-1)"
    />
    <Button
      label="Today"
      outlined
      severity="secondary"
      @click="currentDate = new Date()"
    />
    <Button
      icon="pi pi-chevron-right"
      outlined
      severity="secondary"
      aria-label="Next period"
      @click="move(1)"
    />
    <h3 class="m-0 grow text-center" aria-live="polite">{{ title }}</h3>
    <SelectButton
      v-model="period"
      :options="periodOptions"
      :allow-empty="false"
      aria-label="Calendar period"
    />
  </div>
  <div class="overflow-x-auto">
    <div
      class="grid grid-cols-7 min-w-[700px] border-t border-l border-surface-200 dark:border-surface-700"
    >
      <div
        v-for="day in days.slice(0, 7)"
        :key="format(day, 'yyyy-MM-dd')"
        class="p-2 text-center font-semibold border-r border-b border-surface-200 dark:border-surface-700"
      >
        {{ format(day, 'EEEE') }}
      </div>
      <div
        v-for="day in days"
        :key="format(day, 'yyyy-MM-dd')"
        class="p-2 min-h-28 border-r border-b border-surface-200 dark:border-surface-700"
        :class="{
          'text-muted-color':
            period === 'Month' && !isSameMonth(day, currentDate),
        }"
      >
        <div class="font-semibold">{{ format(day, 'd') }}</div>
        <details
          v-for="sale in salesByDate[format(day, 'yyyy-MM-dd')] || []"
          :key="sale.id"
          class="mt-2 p-2 rounded bg-surface-100 dark:bg-surface-800 text-sm"
        >
          <summary class="cursor-pointer">
            <span class="font-semibold">{{ sale.location }}</span>
            <span class="block">
              {{ sale.start_time || 'Time not set'
              }}<template v-if="sale.start_time && sale.end_time">
                – {{ sale.end_time }}</template
              >
            </span>
          </summary>
          <div class="mt-2 flex flex-wrap gap-y-2">
            <BoothSaleActions :sale="sale" :type="type" />
          </div>
          <label
            v-if="type === 'upcoming' || type === 'past'"
            class="flex items-center gap-2 mt-2"
          >
            <Checkbox
              v-model="sale.in_projections"
              binary
              @change="boothsStore.upsertBoothSale(sale)"
            />
            Include in projections
          </label>
        </details>
      </div>
    </div>
  </div>
</template>
