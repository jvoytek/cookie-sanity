<script setup lang="ts">
  import { watchDebounced, watchDeep } from '@vueuse/core';
  import { useFormKitNodeById } from '@formkit/vue';

  const boothsStore = useBoothsStore();
  const cookiesStore = useCookiesStore();
  const girlsStore = useGirlsStore();
  const formNode = useFormKitNodeById('booth-form');
  const { convert12to24Hour } = useFormatHelpers();

  const inventoryTypeOptions = [
    { label: 'Troop Inventory', value: 'troop' },
    { label: 'Scout Inventory', value: 'scout' },
  ];

  function hideDialog() {
    boothsStore.boothDialogVisible = false;
  }

  async function saveBoothSale() {
    const sale = boothsStore.activeBoothSale;
    if (!sale) return;
    const maximum: unknown = sale.max_sellers;
    const count = Array.isArray(sale.scouts_attending)
      ? sale.scouts_attending.length
      : 0;
    if (
      maximum != null &&
      maximum !== '' &&
      (!Number.isInteger(Number(maximum)) ||
        Number(maximum) < 0 ||
        count > Number(maximum))
    ) {
      formNode.value?.setErrors([
        'Maximum sellers must be a nonnegative integer and at least the number of scouts attending.',
      ]);
      return;
    }
    sale.max_sellers =
      maximum == null || maximum === '' ? null : Number(maximum);
    if (boothsStore.activeBoothSale?.id) {
      boothsStore.upsertBoothSale(boothsStore.activeBoothSale);
    } else if (boothsStore.activeBoothSale) {
      boothsStore.insertBoothSale(boothsStore.activeBoothSale);
    }
    boothsStore.boothDialogVisible = false;
    boothsStore.setActiveBoothSale(null);
  }

  const submitButtonClickHandler = () => {
    if (formNode.value) formNode.value.submit();
  };

  function cancelEditBoothSale() {
    boothsStore.resetActiveBoothSale();
    boothsStore.boothDialogVisible = false;
  }

  watchDebounced(
    () => boothsStore.activeBoothSale?.expected_sales,
    (newTotalCookies, oldTotalCookies) => {
      if (
        !boothsStore.activeBoothSale?.auto_calculate_predicted_cookies ||
        oldTotalCookies === newTotalCookies
      ) {
        return;
      }

      if (oldTotalCookies !== newTotalCookies) {
        boothsStore.setActiveBoothSalePredictedCookies(newTotalCookies || 0);
      }
    },
    { debounce: 200, maxWait: 1000 },
  );

  watchDeep(
    () => boothsStore.activeBoothSale?.predicted_cookies,
    (newCookies, _oldCookies) => {
      if (
        boothsStore.activeBoothSale?.auto_calculate_predicted_cookies ||
        newCookies === undefined
      ) {
        return;
      }

      const sumNewPredictedCookies = Object.values(newCookies).reduce(
        (sum, val) => sum + Number(val || 0),
        0,
      );

      const activeBoothSaleTotalCookies =
        boothsStore.activeBoothSale?.expected_sales || 0;

      if (sumNewPredictedCookies !== activeBoothSaleTotalCookies || 0) {
        boothsStore.setActiveBoothSaleTotalExpectedSales();
      }
    },
  );

  const data = {
    validationRules: {
      ...cookiesStore.customCookieValidationRules,
      time12hour: (node) => {
        const value = node.value;
        if (!value) return true; // Allow empty values (handled by required validation)

        // Regular expression to match 12-hour time format
        // Matches: 9:00 AM, 09:00 AM, 9:00am, 12:30 PM, etc.
        const time12hourRegex = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM|am|pm)$/;

        return time12hourRegex.test(value);
      },
      timeOrder: (node) => {
        const otherTime = node.at(
          node.name === 'start_time' ? 'end_time' : 'start_time',
        )?.value;
        const time = convert12to24Hour(node.value);
        const other = convert12to24Hour(otherTime);
        if (!time || !other) return true;

        return node.name === 'start_time' ? time < other : other < time;
      },
      sellerCapacity: (node) => {
        const scouts = node.at('scouts_attending')?.value;
        const maximum = node.value;
        return (
          maximum == null ||
          maximum === '' ||
          !Array.isArray(scouts) ||
          scouts.length <= Number(maximum)
        );
      },
    },
  };

  const boothSaleDialogFormSchema = computed(() => {
    return [
      {
        $formkit: 'primeDatePicker',
        name: 'sale_date',
        label: 'Date',
        key: 'sale_date',
        placeholder: 'Select date',
        validation: 'required|date',
        wrapperClass: 'grid grid-cols-4 gap-4 items-center',
        labelClass: 'col-span-1',
        innerClass: 'col-span-3 mt-1 mb-1',
        class: 'w-full',
        'date-format': 'mm/dd/yy',
        'show-icon': true,
      },
      {
        $formkit: 'primeInputText',
        name: 'start_time',
        label: 'Start Time',
        key: 'start_time',
        placeholder: '9:00 AM',
        validation: 'required|time12hour|timeOrder',
        validationLabel: 'Start time',
        validationRules: '$validationRules',
        validationMessages: {
          time12hour: 'Please enter time in 12-hour format (e.g., 9:00 AM)',
          timeOrder: 'Start time must not be after end time.',
        },
        wrapperClass: 'grid grid-cols-4 gap-4 items-center',
        labelClass: 'col-span-1',
        innerClass: 'col-span-3 mt-1 mb-1',
        class: 'w-full',
        help: 'Enter time in 12-hour format (e.g., 9:00 AM, 2:30 PM)',
      },
      {
        $formkit: 'primeInputText',
        name: 'end_time',
        label: 'End Time',
        key: 'end_time',
        placeholder: '11:00 AM',
        validation: 'required|time12hour|timeOrder',
        validationLabel: 'End time',
        validationRules: '$validationRules',
        validationMessages: {
          time12hour: 'Please enter time in 12-hour format (e.g., 9:00 AM)',
          timeOrder: 'Start time must not be after end time.',
        },
        wrapperClass: 'grid grid-cols-4 gap-4 items-center',
        labelClass: 'col-span-1',
        innerClass: 'col-span-3 mt-1 mb-1',
        class: 'w-full',
        help: 'Enter time in 12-hour format (e.g., 9:00 AM, 2:30 PM)',
      },
      {
        $formkit: 'primeInputText',
        name: 'location',
        label: 'Location',
        key: 'location',
        placeholder: 'Walmart, Local Grocery Store, etc.',
        validation: 'required',
        wrapperClass: 'grid grid-cols-4 gap-4 items-center',
        labelClass: 'col-span-1',
        innerClass: 'col-span-3 mt-1 mb-1',
        class: 'w-full',
      },
      {
        $formkit: 'primeInputNumber',
        name: 'max_sellers',
        label: 'Maximum Sellers (optional)',
        key: 'max_sellers',
        validation: 'integer|min:0|+sellerCapacity',
        validationRules: '$validationRules',
        validationMessages: {
          sellerCapacity:
            'Maximum sellers must be at least the number of scouts attending.',
        },
        wrapperClass: 'grid grid-cols-4 gap-4 items-center',
        labelClass: 'col-span-1',
        innerClass: 'col-span-3 mt-1 mb-1',
        class: 'w-full',
        help: 'Leave blank for no limit.',
      },
      {
        $formkit: 'primeMultiSelect',
        name: 'scouts_attending',
        options: girlsStore.girlOptions,
        'option-label': 'label',
        'option-value': 'value',
        placeholder: 'Select scouts',
        wrapperClass: 'grid grid-cols-4 gap-4 items-center',
        labelClass: 'col-span-1',
        innerClass: 'col-span-3 mt-1 mb-1',
        class: 'w-full',
        label: 'Scouts Attending',
        key: 'scouts_attending',
        showToggleAll: false,
      },

      {
        $formkit: 'primeSelect',
        name: 'inventory_type',
        label: 'Inventory Type',
        key: 'inventory_type',
        placeholder: 'Choose a type',
        options: inventoryTypeOptions,
        validation: 'required',
        wrapperClass: 'grid grid-cols-4 gap-4 items-center',
        labelClass: 'col-span-1',
        innerClass: 'col-span-3 mt-1 mb-1',
        class: 'w-full',
        'option-label': 'label',
        'option-value': 'value',
      },
      {
        $formkit: 'primeTextarea',
        name: 'notes',
        label: 'Notes (optional)',
        placeholder: 'Notes about this booth sale',
        class: 'w-full',
        rows: 2,
      },
      {
        $el: 'h6',
        children: 'Predicted Cookie Demand',
      },
      {
        $el: 'p',
        children:
          'Enter total starting inventory to auto-calculate cookie variety demand, or manually enter variety estimates. Setup expected cookie variety percentages in Cookie Settings.',
      },
      {
        $formkit: 'primeToggleSwitch',
        name: 'auto_calculate_predicted_cookies',
        label: 'Auto-Calculate Predicted Cookies',
        key: 'auto_calculate_predicted_cookies',
        id: 'auto_calculate_predicted_cookies',
        value: false,
        wrapperClass: 'grid grid-cols-3 gap-4 items-center',
        labelClass: 'col-span-1',
        innerClass: 'col-span-2 mt-1 mb-1',
        class: 'w-full',
      },
      {
        $formkit: 'primeInputNumber',
        name: 'expected_sales',
        label: 'Starting Inventory',
        key: 'expected_sales',
        placeholder: '25, 50, 100, etc.',
        validation: 'required|integer|min:0',
        wrapperClass: 'grid grid-cols-3 gap-4 items-center',
        labelClass: 'col-span-1',
        innerClass: 'col-span-2 mt-1 mb-1',
        class: 'w-full',
        disabled: "$get('auto_calculate_predicted_cookies').value === false",
      },
      {
        $formkit: 'group',
        name: 'predicted_cookies',
        children: cookiesStore.cookieFormFieldsForBoothSales,
        disabled: "$get('auto_calculate_predicted_cookies').value === true",
      },
    ];
  });
</script>

<template>
  <Dialog
    v-model:visible="boothsStore.boothDialogVisible"
    :style="{ width: '550px' }"
    header="Booth Sale Details"
    :modal="true"
    @after-hide="cancelEditBoothSale"
  >
    <div class="flex flex-col gap-6">
      <FormKit
        id="booth-form"
        v-model="boothsStore.activeBoothSale"
        type="form"
        :actions="false"
        @submit="saveBoothSale"
      >
        <FormKitSchema :schema="boothSaleDialogFormSchema" :data="data" />
      </FormKit>
    </div>

    <template #footer>
      <Button label="Cancel" icon="pi pi-times" outlined @click="hideDialog" />
      <Button
        label="Save"
        icon="pi pi-check"
        @click="submitButtonClickHandler"
      />
    </template>
  </Dialog>
</template>
