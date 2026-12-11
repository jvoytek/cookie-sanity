<script setup lang="ts">
  const boothsStore = useBoothsStore();
  const seasonsStore = useSeasonsStore();
  const notificationHelpers = useNotificationHelpers();
  const toast = useToast();
  const requestUrl = useRequestURL();
  const { isMobile } = useDevice();
  const importDialogVisible = ref(false);
  const savingPublish = ref(false);

  const publishSignUps = computed({
    get: () => seasonsStore.currentSeason?.publish_booth_sale_sign_ups ?? false,
    set: async (value: boolean) => {
      const season = seasonsStore.currentSeason;
      if (!season?.id || season.id <= 0 || savingPublish.value) return;
      savingPublish.value = true;
      try {
        await seasonsStore.upsertSeason({
          ...season,
          publish_booth_sale_sign_ups: value,
        });
        await seasonsStore.fetchSeasons();
      } catch (error) {
        notificationHelpers.addError(error as Error);
      } finally {
        savingPublish.value = false;
      }
    },
  });
  const signUpUrl = computed(() => {
    const id = seasonsStore.currentSeason?.id;
    return id && id > 0
      ? `${requestUrl.origin}/booth-signups?season=${encodeURIComponent(id)}`
      : '';
  });

  async function copySignUpUrl() {
    if (!navigator.clipboard) {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Clipboard API not available in this browser',
        life: 3000,
      });
      return;
    }
    try {
      await navigator.clipboard.writeText(signUpUrl.value);
      toast.add({
        severity: 'success',
        summary: 'Copied',
        detail: 'Booth sign-up link copied to clipboard',
        life: 3000,
      });
    } catch {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to copy link to clipboard',
        life: 3000,
      });
    }
  }

  const view = ref('List');
  const viewOptions = [
    { value: 'List', icon: 'pi pi-list' },
    { value: 'Calendar', icon: 'pi pi-calendar' },
  ];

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
        <Toolbar class="mb-6">
          <template #start>
            <Button
              :label="!isMobile ? 'New Booth Sale' : ''"
              icon="pi pi-plus"
              severity="secondary"
              class="mr-2"
              @click="openNew"
            />
            <Button
              v-if="!isMobile"
              label="Import"
              icon="pi pi-upload"
              severity="secondary"
              outlined
              @click="openImport"
            />
            <div class="flex flex-wrap items-center gap-2 ml-2">
              <label for="publish-booth-sign-ups">Publish Sign-Ups</label>
              <ToggleSwitch
                v-model="publishSignUps"
                input-id="publish-booth-sign-ups"
                :disabled="savingPublish || !signUpUrl"
              />
              <template v-if="publishSignUps && signUpUrl">
                <Button
                  :label="!isMobile ? 'Copy Link' : ''"
                  icon="pi pi-copy"
                  outlined
                  @click="copySignUpUrl"
                />
              </template>
            </div>
          </template>
          <template #end>
            <SelectButton
              v-model="view"
              :options="viewOptions"
              optionLabel="value"
              optionValue="value"
              :allow-empty="false"
              aria-label="Booth sales view"
              aria-labelledby="custom"
              ><template #option="slotProps">
                <i :class="slotProps.option.icon"></i> </template
            ></SelectButton>
          </template>
        </Toolbar>
        <ClientOnly>
          <div v-if="!isMobile">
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
        </ClientOnly>
      </div>
      <ClientOnly>
        <div v-if="isMobile">
          <Accordion value="0">
            <AccordionPanel value="0">
              <AccordionHeader
                >Upcoming Sales ({{
                  boothsStore.upcomingBoothSales.length
                }})</AccordionHeader
              >
              <AccordionContent>
                <BoothsMobileView
                  v-if="view === 'List'"
                  :booths="boothsStore.upcomingBoothSales"
                  type="upcoming"
                /><BoothsCalendar
                  v-else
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
                  v-if="view === 'List'"
                  :booths="boothsStore.pastBoothSales"
                  type="past"
                /><BoothsCalendar
                  v-else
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
                  v-if="view === 'List'"
                  :booths="boothsStore.recordedBoothSales"
                  type="recorded"
                /><BoothsCalendar
                  v-else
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
                  v-if="view === 'List'"
                  :booths="boothsStore.archivedBoothSales"
                  type="archived"
                /><BoothsCalendar
                  v-else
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
    <NoCookiesOverlay />
  </div>
</template>
