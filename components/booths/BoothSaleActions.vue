<script setup lang="ts">
  import type { BoothSale } from '@/types/types';
  import type { Json } from '~/types/supabase';

  const props = defineProps<{
    sale: BoothSale;
    type: 'upcoming' | 'past' | 'recorded' | 'archived';
  }>();

  const boothsStore = useBoothsStore();
  const menu = ref();

  function editBoothSale(sale: BoothSale) {
    boothsStore.setActiveBoothSale(sale);
    boothsStore.boothDialogVisible = true;
  }

  function duplicateBoothSale(sale: BoothSale) {
    const {
      id,
      created_at,
      scouts_attending,
      cookies_sold,
      status,
      cash_breakdown,
      credit_receipts,
      cash_receipts,
      other_receipts,
      ...saleCopy
    } = sale;
    saleCopy.status = null;
    editBoothSale({ ...saleCopy });
  }

  const cookiesSoldGreaterThanOne = (cookiesSold: Json | null) => {
    if (cookiesSold === null) return false;
    const totalSold = Object.values(cookiesSold).reduce(
      (sum, val) => sum + Number(val || 0),
      0,
    );
    return totalSold > 0;
  };

  const showCommitButton = computed(
    () =>
      props.sale.status !== 'archived' &&
      props.sale.status !== 'committed' &&
      props.sale.inventory_type === 'troop' &&
      !cookiesSoldGreaterThanOne(props.sale.cookies_sold),
  );
  const showUnCommitButton = computed(
    () =>
      props.sale.status === 'committed' &&
      props.sale.inventory_type === 'troop' &&
      !cookiesSoldGreaterThanOne(props.sale.cookies_sold),
  );
  const showDistributeButton = computed(
    () =>
      props.sale.inventory_type === 'troop' &&
      props.type === 'recorded' &&
      cookiesSoldGreaterThanOne(props.sale.cookies_sold),
  );

  const moreActions = computed(() => [
    {
      label:
        props.sale.status !== 'archived'
          ? 'Archive Booth Sale'
          : 'Unarchive Booth Sale',
      icon: props.sale.status !== 'archived' ? 'pi pi-inbox' : 'pi pi-undo',
      command: () =>
        props.sale.status !== 'archived'
          ? boothsStore.archiveBoothSale(props.sale)
          : boothsStore.unarchiveBoothSale(props.sale),
    },
    {
      label: 'Duplicate Booth Sale',
      icon: 'pi pi-copy',
      command: () => duplicateBoothSale(props.sale),
    },
    {
      label: 'Delete Booth Sale',
      icon: 'pi pi-trash',
      command: () => {
        boothsStore.setActiveBoothSale(props.sale);
        boothsStore.deleteBoothSaleDialogVisible = true;
      },
    },
  ]);
</script>

<template>
  <Button
    v-if="type !== 'archived'"
    v-tooltip.bottom="'Edit Sale'"
    icon="pi pi-pencil"
    outlined
    class="mr-2"
    aria-label="Edit Sale"
    @click="editBoothSale(sale)"
  />
  <Button
    v-if="showCommitButton"
    v-tooltip.bottom="
      'Mark this sale committed to remove starting inventory from inventory calculations. Click this when you have checked out inventory for this booth sale and want to reflect that in inventory calculations, but you have not yet recorded actual sales data.'
    "
    icon="pi pi-truck"
    outlined
    severity="secondary"
    class="mr-2"
    aria-label="Mark as Committed"
    @click="boothsStore.markCommittedBoothSale(sale)"
  />
  <Button
    v-if="showUnCommitButton"
    v-tooltip.bottom="'Unmark as Committed'"
    icon="pi pi-undo"
    outlined
    severity="secondary"
    class="mr-2"
    aria-label="Unmark as Committed"
    @click="boothsStore.unmarkCommittedBoothSale(sale)"
  />
  <Button
    v-if="type !== 'archived'"
    v-tooltip.bottom="'Record Sales'"
    icon="pi pi-list-check"
    outlined
    severity="secondary"
    class="mr-2"
    aria-label="Record Sales"
    @click="boothsStore.openRecordSalesDialog(sale)"
  />
  <Button
    v-if="showDistributeButton"
    v-tooltip.bottom="'Distribute Sales to Girls'"
    icon="pi pi-sparkles"
    outlined
    severity="secondary"
    class="mr-2"
    aria-label="Distribute Sales to Girls"
    @click="boothsStore.openDistributeSalesDialog(sale)"
  />
  <NuxtLink
    v-if="type !== 'recorded' && type !== 'archived'"
    :to="`/booth-sale-print?boothSaleId=${sale.id}`"
    target="_blank"
  >
    <Button
      v-tooltip.bottom="'Print Worksheet'"
      icon="pi pi-print"
      outlined
      severity="secondary"
      class="mr-2"
      aria-label="Print Worksheet"
    />
  </NuxtLink>
  <Button
    type="button"
    icon="pi pi-ellipsis-v"
    outlined
    severity="secondary"
    aria-label="More sale actions"
    aria-haspopup="true"
    @click="menu.toggle($event)"
  />
  <Menu ref="menu" :model="moreActions" :popup="true" />
  <div v-if="type !== 'archived'" class="inline-block mr-2">
    <BoothSaleAddToCalendarButton :booth-sale="sale" />
  </div>
</template>
