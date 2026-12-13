<script setup lang="ts">
  import type { BoothSale } from '@/types/types';

  const props = defineProps<{
    type: 'upcoming' | 'past' | 'recorded' | 'archived';
    booths: BoothSale[];
  }>();

  const boothsStore = useBoothsStore();
  const girlsStore = useGirlsStore();
  const { formatCurrency, convert12to24Hour } = useFormatHelpers();
  const dialogVisible = ref(false);
  const sortField = ref('sale_date');
  const sortOrder = ref(1);
  const filterField = ref('location');
  const filterText = ref('');

  const fields = computed(() => [
    { label: 'Date', value: 'sale_date' },
    { label: 'Time', value: 'start_time' },
    { label: 'Location', value: 'location' },
    { label: 'Scouts', value: 'scouts_attending' },
    { label: 'Inventory Type', value: 'inventory_type' },
    { label: 'Starting Inventory', value: 'expected_sales' },
    ...(props.type === 'recorded' || props.type === 'archived'
      ? [
          { label: 'Packages Sold', value: 'packages_sold' },
          { label: 'Sales', value: 'total_sales' },
          { label: 'Cash Receipts', value: 'cash_receipts' },
          ...(props.type === 'recorded'
            ? [{ label: 'Credit Receipts', value: 'credit_receipts' }]
            : []),
          { label: 'Other Receipts', value: 'other_receipts' },
        ]
      : [
          { label: 'Committed', value: 'committed' },
          { label: 'In Projections', value: 'in_projections' },
        ]),
  ]);

  function fieldValue(booth: BoothSale, field: string): string | number {
    if (field === 'scouts_attending') {
      return girlsStore.getGirlNamesByIdList(booth.scouts_attending) || '';
    }
    if (field === 'committed')
      return booth.status === 'committed' ? 'Yes' : 'No';
    if (field === 'in_projections') return booth.in_projections ? 'Yes' : 'No';
    return (booth[field as keyof BoothSale] as string | number) ?? '';
  }

  const visibleBooths = computed(() => {
    const search = filterText.value.trim().toLocaleLowerCase();
    return props.booths
      .filter((booth) =>
        String(fieldValue(booth, filterField.value))
          .toLocaleLowerCase()
          .includes(search),
      )
      .slice()
      .sort((a, b) => {
        let left = fieldValue(a, sortField.value);
        let right = fieldValue(b, sortField.value);
        if (sortField.value === 'sale_date') {
          left = new Date(left).getTime() || 0;
          right = new Date(right).getTime() || 0;
        } else if (sortField.value === 'start_time') {
          left = convert12to24Hour(String(left)) || '';
          right = convert12to24Hour(String(right)) || '';
        }
        return (
          (typeof left === 'number' && typeof right === 'number'
            ? left - right
            : String(left).localeCompare(String(right), undefined, {
                numeric: true,
                sensitivity: 'base',
              })) * sortOrder.value
        );
      });
  });
</script>

<template>
  <Button
    label="Filter & Sort"
    icon="pi pi-filter"
    outlined
    class="mb-4"
    @click="dialogVisible = true"
  />
  <DataView :value="visibleBooths" layout="list">
    <template #empty>
      <div class="p-4 text-center text-muted-color">No booth sales found.</div>
    </template>
    <template #list="{ items }">
      <div class="flex flex-col">
        <div
          v-for="sale in items"
          :key="sale.id"
          class="py-4 border-t border-surface break-words min-w-0"
        >
          <div class="font-bold">{{ sale.location }}</div>
          <div>
            <NuxtTime :datetime="sale.sale_date" time-zone="UTC" />
            <span v-if="sale.start_time">
              · {{ sale.start_time
              }}<span v-if="sale.end_time"> - {{ sale.end_time }}</span>
            </span>
          </div>
          <div>
            Scouts: {{ girlsStore.getGirlNamesByIdList(sale.scouts_attending) }}
          </div>
          <div>Inventory Type: {{ sale.inventory_type }}</div>
          <div>Starting Inventory: {{ sale.expected_sales }}</div>
          <template v-if="type === 'recorded' || type === 'archived'">
            <div>Packages Sold: {{ sale.packages_sold }}</div>
            <div>Sales: {{ formatCurrency(sale.total_sales) }}</div>
            <div>
              Cash Receipts: {{ formatCurrency(sale.cash_receipts || 0) }}
            </div>
            <div v-if="type === 'recorded'">
              Credit Receipts: {{ formatCurrency(sale.credit_receipts || 0) }}
            </div>
            <div>
              Other Receipts: {{ formatCurrency(sale.other_receipts || 0) }}
            </div>
          </template>
          <template v-else>
            <div>
              Committed: {{ sale.status === 'committed' ? 'Yes' : 'No' }}
            </div>
            <div class="flex items-center gap-2">
              <Checkbox
                v-model="sale.in_projections"
                :input-id="`projections-${sale.id}`"
                binary
                @change="boothsStore.upsertBoothSale(sale)"
              />
              <label :for="`projections-${sale.id}`">In Projections</label>
            </div>
          </template>
          <div class="flex flex-wrap gap-y-2 mt-3">
            <BoothSaleActions :sale="sale" :type="type" />
          </div>
        </div>
      </div>
    </template>
  </DataView>
  <Dialog
    v-model:visible="dialogVisible"
    header="Filter & Sort"
    modal
    :style="{ width: '450px', maxWidth: '95vw' }"
  >
    <div class="flex flex-col gap-3">
      <label for="booth-sort-field">Sort by</label>
      <Select
        id="booth-sort-field"
        v-model="sortField"
        :options="fields"
        option-label="label"
        option-value="value"
        class="w-full"
      />
      <label for="booth-sort-order">Sort order</label>
      <Select
        id="booth-sort-order"
        v-model="sortOrder"
        :options="[
          { label: 'Ascending', value: 1 },
          { label: 'Descending', value: -1 },
        ]"
        option-label="label"
        option-value="value"
        class="w-full"
      />
      <label for="booth-filter-field">Filter by</label>
      <Select
        id="booth-filter-field"
        v-model="filterField"
        :options="fields"
        option-label="label"
        option-value="value"
        class="w-full"
      />
      <label for="booth-filter-text">Search</label>
      <InputText id="booth-filter-text" v-model="filterText" class="w-full" />
      <div class="flex justify-between gap-2">
        <Button label="Clear filter" text @click="filterText = ''" />
        <Button label="Show results" @click="dialogVisible = false" />
      </div>
    </div>
  </Dialog>
</template>
