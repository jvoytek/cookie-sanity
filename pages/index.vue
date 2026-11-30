<template>
  <div>
    <DashboardQuickNumbers />
    <div class="grid grid-cols-12 gap-8">
      <div class="hidden md:block col-span-12 mb-8">
        <LazyInventoryProjectionChart v-if="showProjectionChart" />
      </div>
    </div>
    <div class="grid grid-cols-12 gap-8">
      <PackagesDistributedChart class="col-span-12 md:col-span-6" />
      <TroopInventoryChart class="col-span-12 md:col-span-6" />
    </div>
    <div class="grid grid-cols-12 gap-8">
      <NextBoothSaleWidget class="col-span-12 md:col-span-4" />
    </div>
  </div>
</template>
<script setup lang="ts">
  const { isMobile } = useDevice();
  const isMounted = ref(false);
  onMounted(() => {
    isMounted.value = true;
  });

  // Only mount the chart on the client, at or above the md breakpoint
  const showProjectionChart = computed(
    () => isMounted.value && !isMobile.value,
  );
</script>
