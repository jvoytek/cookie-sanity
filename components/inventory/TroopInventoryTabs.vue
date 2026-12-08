<script setup lang="ts">
  import type { NewOrder } from '@/types/types';
  const loading = ref(true);
  const { isMobile } = useDevice();

  loading.value = true;

  const ordersStore = useTransactionsStore();
  const cookiesStore = useCookiesStore();
  const transactionHelpers = useTransactionHelpers();
  const neededCookiesInfo = ref();

  loading.value = false;

  function openNew() {
    transactionHelpers.editTransaction(
      { status: 'pending' } as NewOrder,
      'troop',
    );
  }

  function openNeededCookies(
    projection:
      | 'afterPending'
      | 'afterPendingIncludingRequests'
      | 'afterPendingIncludingBooths',
  ) {
    const cookies = Object.fromEntries(
      cookiesStore
        .allCookiesWithInventoryTotals(true)
        .filter((cookie) => !cookie.is_virtual)
        .map((cookie) => [
          cookie.abbreviation,
          Math.max(0, -(cookie[projection] || 0)),
        ]),
    );
    transactionHelpers.editTransaction(
      {
        status: 'pending',
        type: 'C2T',
        auto_calculate_cookies: false,
        cookies,
        total_cookies: Object.values(cookies).reduce(
          (sum, quantity) => sum + quantity,
          0,
        ),
      },
      'troop',
    );
  }

  const neededCookiesOptions = [
    {
      label: 'Including Requests',
      command: () => openNeededCookies('afterPendingIncludingRequests'),
    },
    {
      label: 'Including Booths',
      command: () => openNeededCookies('afterPendingIncludingBooths'),
    },
  ];
</script>

<template>
  <div class="col-span-12 lg:col-span-12 xl:col-span-12">
    <div class="card">
      <h5>Troop Inventory</h5>
      <Toolbar class="mb-6">
        <template #start>
          <div class="flex flex-wrap items-center gap-2">
            <Button
              label="New Troop Transaction"
              icon="pi pi-plus"
              severity="secondary"
              @click="openNew"
            />
            <SplitButton
              label="Add needed cookies"
              icon="pi pi-plus"
              :model="neededCookiesOptions"
              @click="openNeededCookies('afterPending')"
            />
            <Button
              icon="pi pi-info-circle"
              text
              rounded
              aria-label="About adding needed cookies"
              @click="neededCookiesInfo.toggle($event)"
            />
            <Popover ref="neededCookiesInfo">
              Opens a new Council to Troop transaction with shortages from the
              After Pending projection. Use the dropdown to choose Including
              Requests or Including Booths instead. You can review and change
              the quantities before saving.
            </Popover>
          </div>
        </template>
      </Toolbar>
      <ClientOnly>
        <div v-if="!isMobile">
          <Tabs value="0">
            <TabList>
              <Tab value="0" class="flex items-center gap-2"
                ><i class="pi pi-box" />Current Inventory</Tab
              >
              <Tab value="1" class="flex items-center gap-2"
                ><i class="pi pi-truck" />Pending ({{
                  ordersStore.pendingTroopTransactionListCount
                }})</Tab
              >
              <Tab value="2" class="flex items-center gap-2"
                ><i class="pi pi-check" />Completed ({{
                  ordersStore.completedTroopTransactionListCount
                }})</Tab
              >
              <Tab value="3" class="flex items-center gap-2"
                ><i class="pi pi-check-circle" />Recorded ({{
                  ordersStore.recordedTroopTransactionListCount
                }})</Tab
              >
            </TabList>
            <TabPanels>
              <TabPanel value="0">
                <TroopCurrentInventoryDataTable />
              </TabPanel>
              <TabPanel value="1">
                <TransactionsDataTable
                  :orders="ordersStore.pendingTroopTransactionList"
                  transaction-types="troop"
                />
              </TabPanel>
              <TabPanel value="2">
                <TransactionsDataTable
                  :orders="ordersStore.completedTroopTransactionList"
                  transaction-types="troop"
                />
              </TabPanel>
              <TabPanel value="3">
                <TransactionsDataTable
                  :orders="ordersStore.recordedTroopTransactionList"
                  transaction-types="troop"
                  :paginated="true"
                />
              </TabPanel>
            </TabPanels>
          </Tabs>
        </div>
      </ClientOnly>
    </div>

    <ClientOnly>
      <div v-if="isMobile">
        <Accordion value="0">
          <AccordionPanel value="0">
            <AccordionHeader>
              <span class="flex items-center gap-2 w-full">
                <i class="pi pi-box" /><span>Current Inventory</span>
              </span>
            </AccordionHeader>
            <AccordionContent
              :pt="{ contentWrapper: { class: 'min-w-0 w-full' } }"
            >
              <TroopCurrentInventoryDataTable />
            </AccordionContent>
          </AccordionPanel>
          <AccordionPanel value="1">
            <AccordionHeader>
              <span class="flex items-center gap-2 w-full">
                <i class="pi pi-truck" />
                <span>Pending</span>
                <Badge
                  :value="ordersStore.pendingTroopTransactionListCount"
                  class="ml-auto mr-2"
                />
              </span>
            </AccordionHeader>
            <AccordionContent
              :pt="{ contentWrapper: { class: 'min-w-0 w-full' } }"
            >
              <TransactionsDataTable
                :orders="ordersStore.pendingTroopTransactionList"
                transaction-types="troop"
            /></AccordionContent>
          </AccordionPanel>
          <AccordionPanel value="2">
            <AccordionHeader>
              <span class="flex items-center gap-2 w-full">
                <i class="pi pi-check" />
                <span>Completed</span>
                <Badge
                  :value="ordersStore.completedTroopTransactionListCount"
                  class="ml-auto mr-2"
                />
              </span>
            </AccordionHeader>
            <AccordionContent
              :pt="{ contentWrapper: { class: 'min-w-0 w-full' } }"
            >
              <TransactionsDataTable
                :orders="ordersStore.completedTroopTransactionList"
                transaction-types="troop"
              />
            </AccordionContent>
          </AccordionPanel>
          <AccordionPanel value="3">
            <AccordionHeader>
              <span class="flex items-center gap-2 w-full">
                <i class="pi pi-check-circle" />
                <span>Recorded</span>
                <Badge
                  :value="ordersStore.recordedTroopTransactionListCount"
                  class="ml-auto mr-2"
                />
              </span>
            </AccordionHeader>
            <AccordionContent
              :pt="{ contentWrapper: { class: 'min-w-0 w-full' } }"
            >
              <TransactionsDataTable
                :orders="ordersStore.recordedTroopTransactionList"
                transaction-types="troop"
              />
            </AccordionContent>
          </AccordionPanel>
        </Accordion>
      </div>
    </ClientOnly>
  </div>
</template>
