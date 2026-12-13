<script setup lang="ts">
  import type { FormKitNode } from '@formkit/core';

  const ordersStore = useTransactionsStore();
  const cookiesStore = useCookiesStore();
  const form = ref<{ node: FormKitNode } | null>(null);
  const transactionHelpers = useTransactionHelpers();

  const submitHandler = () => {
    transactionHelpers.saveTransaction();
  };

  const submitButtonClickHandler = () => {
    form.value?.node.submit();
  };

  const roundUpToFullCases = async () => {
    const node = form.value?.node;
    if (!node) return;

    await node.settled;
    const cookies = node.at('cookies');
    if (!cookies) return;

    await node.at('auto_calculate_cookies')?.input(false);
    for (const cookie of cookies.children) {
      const quantity = cookie.value;
      if (quantity === null || quantity === undefined || quantity === '')
        continue;
      const amount = Number(quantity);
      if (!Number.isFinite(amount) || amount === 0) continue;
      cookie.input(Math.sign(amount) * Math.ceil(Math.abs(amount) / 12) * 12);
    }
  };

  const data = {
    validationRules: cookiesStore.customCookieValidationRules, // Add the 'overBooking' function to the validationRules
  };

  const handleAfterHide = () => {
    transactionHelpers.cancelEditTransaction();
  };
</script>

<template>
  <Dialog
    v-model:visible="ordersStore.editTransactionDialogVisible"
    :style="{ width: '450px' }"
    header="Transaction Details"
    :modal="true"
    @after-hide="handleAfterHide"
  >
    <div class="flex flex-col gap-6">
      <FormKit
        id="transaction-form"
        ref="form"
        v-model="ordersStore.activeTransaction"
        type="form"
        :actions="false"
        @submit="submitHandler"
      >
        <!-- Render the dynamic form using the schema -->
        <FormKitSchema
          :schema="ordersStore.transactionDialogFormSchema.value"
          :data="data"
        />
      </FormKit>
    </div>
    <template #footer>
      <Button
        icon="pi pi-box"
        label="Round Up"
        v-tooltip="'Round up to full cases of 12 packages'"
        text
        @click="roundUpToFullCases"
      />
      <Button
        label="Cancel"
        icon="pi pi-times"
        text
        @click="transactionHelpers.hideDialog"
      />
      <Button
        label="Save"
        icon="pi pi-check"
        @click="submitButtonClickHandler"
      />
    </template>
  </Dialog>
</template>
