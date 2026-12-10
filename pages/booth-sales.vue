<script setup lang="ts">
  const boothsStore = useBoothsStore();
  const { isMobile } = useDevice();
  const importDialogVisible = ref(false);
  const view = ref('List');
  const viewOptions = ['List', 'Calendar'];

  function openNew() {
    boothsStore.setActiveBoothSale(null);
    boothsStore.boothDialogVisible = true;
  }

  function openImport() {
    importDialogVisible.value = true;
  }
</script>

<template>
  <div class="grid grid-cols-12 gap-8 relative">
    <div class="col-span-12">
      <div class="card">
        <h5>Booth Sales</h5>
        <p>
          Schedule booth sales and predict cookie demand for inventory planning.
        </p>

        <ClientOnly>
          <div v-if="!isMobile">
            <Toolbar class="mb-6">
              <template #start>
                <Button
                  label="New Booth Sale"
                  icon="pi pi-plus"
                  severity="secondary"
                  class="mr-2"
                  @click="openNew"
                />
                <Button
                  label="Import"
                  icon="pi pi-upload"
                  severity="secondary"
                  outlined
                  @click="openImport"
                />
              </template>
              <template #end>
                <SelectButton
                  v-model="view"
                  :options="viewOptions"
                  :allow-empty="false"
                  aria-label="Booth sales view"
                />
              </template>
            </Toolbar>
            <Tabs value="0">
              <TabList>
                <Tab value="0" class="flex items-center gap-2"
                  ><i class="pi pi-calendar" />Upcoming Sales ({{
                    boothsStore.upcomingBoothSales.length
                  }})</Tab
                >
                <Tab value="2" class="flex items-center gap-2"
                  ><i class="pi pi-clock" />Past Sales ({{
                    boothsStore.pastBoothSales.length
                  }})</Tab
                >
                <Tab value="3" class="flex items-center gap-2"
                  ><i class="pi pi-list-check" />Recorded Sales ({{
                    boothsStore.recordedBoothSales.length
                  }})</Tab
                >
                <Tab value="4" class="flex items-center gap-2"
                  ><i class="pi pi-inbox" />Archived ({{
                    boothsStore.archivedBoothSales.length
                  }})</Tab
                >
              </TabList>
              <TabPanels>
                <TabPanel value="0"
                  ><BoothsDataTable
                    v-if="view === 'List'"
                    :booths="boothsStore.upcomingBoothSales"
                    type="upcoming" /><BoothsCalendar
                    v-else
                    :booths="boothsStore.upcomingBoothSales"
                    type="upcoming"
                /></TabPanel>
                <TabPanel value="2"
                  ><BoothsDataTable
                    v-if="view === 'List'"
                    :booths="boothsStore.pastBoothSales"
                    type="past" /><BoothsCalendar
                    v-else
                    :booths="boothsStore.pastBoothSales"
                    type="past"
                /></TabPanel>
                <TabPanel value="3"
                  ><BoothsDataTable
                    v-if="view === 'List'"
                    :booths="boothsStore.recordedBoothSales"
                    type="recorded" /><BoothsCalendar
                    v-else
                    :booths="boothsStore.recordedBoothSales"
                    type="recorded"
                /></TabPanel>
                <TabPanel value="4"
                  ><BoothsDataTable
                    v-if="view === 'List'"
                    :booths="boothsStore.archivedBoothSales"
                    type="archived" /><BoothsCalendar
                    v-else
                    :booths="boothsStore.archivedBoothSales"
                    type="archived"
                /></TabPanel>
              </TabPanels>
            </Tabs>
          </div>
          <div v-else>
            <div class="flex flex-wrap gap-2 mb-6">
              <Button
                label="New Booth Sale"
                icon="pi pi-plus"
                severity="secondary"
                @click="openNew"
              />
              <Button
                label="Import"
                icon="pi pi-upload"
                severity="secondary"
                outlined
                @click="openImport"
              />
            </div>
            <Accordion value="0">
              <AccordionPanel value="0">
                <AccordionHeader
                  >Upcoming Sales ({{
                    boothsStore.upcomingBoothSales.length
                  }})</AccordionHeader
                >
                <AccordionContent>
                  <BoothsMobileView
                    :booths="boothsStore.upcomingBoothSales"
                    type="upcoming"
                  />
                </AccordionContent>
              </AccordionPanel>
              <AccordionPanel value="2">
                <AccordionHeader
                  >Past Sales ({{
                    boothsStore.pastBoothSales.length
                  }})</AccordionHeader
                >
                <AccordionContent>
                  <BoothsMobileView
                    :booths="boothsStore.pastBoothSales"
                    type="past"
                  />
                </AccordionContent>
              </AccordionPanel>
              <AccordionPanel value="3">
                <AccordionHeader
                  >Recorded Sales ({{
                    boothsStore.recordedBoothSales.length
                  }})</AccordionHeader
                >
                <AccordionContent>
                  <BoothsMobileView
                    :booths="boothsStore.recordedBoothSales"
                    type="recorded"
                  />
                </AccordionContent>
              </AccordionPanel>
              <AccordionPanel value="4">
                <AccordionHeader
                  >Archived ({{
                    boothsStore.archivedBoothSales.length
                  }})</AccordionHeader
                >
                <AccordionContent>
                  <BoothsMobileView
                    :booths="boothsStore.archivedBoothSales"
                    type="archived"
                  />
                </AccordionContent>
              </AccordionPanel>
            </Accordion>
          </div>
        </ClientOnly>

        <BoothSaleDialog />
        <BoothSaleDeleteDialog />
        <BoothSaleRecordDialog />
        <BoothSaleDistributeDialog />
        <ImportBoothSalesDialog v-model:visible="importDialogVisible" />
      </div>
    </div>
    <NoCookiesOverlay />
  </div>
</template>
