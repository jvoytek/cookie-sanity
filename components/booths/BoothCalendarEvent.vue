<script setup lang="ts">
  import type { BoothSale } from '@/types/types';

  const props = defineProps<{
    sale: BoothSale;
    type: 'upcoming' | 'past' | 'recorded' | 'archived';
  }>();

  const boothsStore = useBoothsStore();
  const popover = ref();
  const severity = computed(() =>
    props.sale.inventory_type === 'troop' ? 'info' : 'secondary',
  );
</script>

<template>
  <div class="mt-2">
    <Badge
      :severity="severity"
      class="w-full"
      style="height: auto; padding: 0; display: block; font-weight: normal"
    >
      <button
        type="button"
        class="w-full p-2 rounded text-sm text-left cursor-pointer"
        aria-haspopup="dialog"
        @click="popover.toggle($event)"
      >
        <span class="font-semibold hidden md:block">{{ sale.location }}</span>
        <span class="font-semibold block md:hidden"
          >{{ sale.location.slice(0, 1) }}.</span
        >
        <span class="hidden md:block">
          {{ sale.start_time || 'Time not set'
          }}<template v-if="sale.start_time && sale.end_time">
            – {{ sale.end_time }}</template
          >
        </span>
      </button>
    </Badge>
    <Popover ref="popover">
      <div class="font-semibold">{{ sale.location }}</div>
      <div>
        {{ sale.start_time || 'Time not set'
        }}<template v-if="sale.start_time && sale.end_time">
          – {{ sale.end_time }}</template
        >
      </div>
      <div class="mt-2">
        <BoothSaleActions :sale="sale" :type="type" />
      </div>
      <label
        v-if="type === 'upcoming' || type === 'past'"
        class="flex items-center gap-2 mt-2"
      >
        <Checkbox
          :model-value="sale.in_projections"
          binary
          @update:model-value="
            boothsStore.upsertBoothSale({ ...sale, in_projections: $event })
          "
        />
        Include in projections
      </label>
    </Popover>
  </div>
</template>
