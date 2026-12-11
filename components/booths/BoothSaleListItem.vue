<script setup lang="ts">
  const props = defineProps<{
    location: string;
    date: string;
    start_time: string | null;
    end_time: string | null;
    scouts_attending: string;
    scouts_attending_ids: number[];
    sellerId: number | null;
    max_sellers: number | null;
  }>();

  function remaining(
    max_sellers: number | null,
    scouts_attending_ids: number[],
  ): number | string {
    return max_sellers === null
      ? 'Unlimited'
      : Math.max(0, max_sellers - scouts_attending_ids.length);
  }
</script>
<template>
  <div class="font-bold">
    <i
      v-if="scouts_attending_ids.includes(props.sellerId ?? -1)"
      class="pi pi-check-square text-green-600 mr-2"
    />{{ location }}
  </div>
  <div>
    <NuxtTime
      :datetime="date"
      weekday="short"
      year="numeric"
      month="short"
      day="numeric"
      time-zone="UTC"
    />
    <span v-if="start_time">
      · {{ start_time }}<span v-if="end_time"> - {{ end_time }}</span>
    </span>
  </div>
  <div>
    Signed Up: {{ scouts_attending }} ({{
      remaining(max_sellers, scouts_attending_ids)
    }}
    spot(s) remaining)
  </div>
</template>
