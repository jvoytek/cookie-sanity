<script setup lang="ts">
  import type { Database, Json } from '@/types/supabase';

  definePageMeta({ layout: 'login' });

  type Seller = {
    id: number;
    first_name: string;
    preferred_name: string | null;
    last_initial: string | null;
  };
  type Booth = {
    id: number;
    sale_date: string;
    start_time: string | null;
    end_time: string | null;
    location: string;
    scouts_attending: number[];
    max_sellers: number | null;
  };
  type SignupData = { sellers: Seller[]; booths: Booth[] };

  const route = useRoute();
  const client = useSupabaseClient<Database>();
  const { formatDate, formatTime } = useFormatHelpers();
  const data = ref<SignupData | null>(null);
  const sellerId = ref<number | null>(null);
  const selectedBooths = ref<number[]>([]);
  const loading = ref(false);
  const saving = ref(false);
  const errorMessage = ref('');
  const successMessage = ref('');
  let generation = 0;

  const seasonId = computed(() => {
    const value = route.query.season;
    if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null;
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
  });

  function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  function isId(value: unknown): value is number {
    return (
      typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    );
  }

  function parseData(value: Json): SignupData | null {
    if (value === null) return null;
    if (
      !isRecord(value) ||
      !Array.isArray(value.sellers) ||
      !Array.isArray(value.booths)
    ) {
      throw new Error('Invalid signup data.');
    }
    const sellers = value.sellers.map((seller: unknown): Seller => {
      if (
        !isRecord(seller) ||
        !isId(seller.id) ||
        typeof seller.first_name !== 'string' ||
        !(
          seller.preferred_name === null ||
          typeof seller.preferred_name === 'string'
        ) ||
        !(
          seller.last_initial === null ||
          typeof seller.last_initial === 'string'
        )
      )
        throw new Error('Invalid seller data.');
      return {
        id: seller.id,
        first_name: seller.first_name,
        preferred_name: seller.preferred_name,
        last_initial: seller.last_initial,
      };
    });
    const booths = value.booths.map((booth: unknown): Booth => {
      if (
        !isRecord(booth) ||
        !isId(booth.id) ||
        typeof booth.sale_date !== 'string' ||
        typeof booth.location !== 'string' ||
        !(booth.start_time === null || typeof booth.start_time === 'string') ||
        !(booth.end_time === null || typeof booth.end_time === 'string') ||
        !(
          booth.max_sellers === null ||
          (typeof booth.max_sellers === 'number' &&
            Number.isSafeInteger(booth.max_sellers) &&
            booth.max_sellers >= 0)
        ) ||
        !(
          booth.scouts_attending === null ||
          (Array.isArray(booth.scouts_attending) &&
            booth.scouts_attending.every(isId))
        )
      ) {
        throw new Error('Invalid booth data.');
      }
      return {
        id: booth.id,
        sale_date: booth.sale_date,
        start_time: booth.start_time,
        end_time: booth.end_time,
        location: booth.location,
        scouts_attending: [
          ...new Set((booth.scouts_attending ?? []) as number[]),
        ],
        max_sellers: booth.max_sellers,
      };
    });
    return { sellers, booths };
  }

  function remaining(booth: Booth) {
    return booth.max_sellers === null
      ? null
      : Math.max(0, booth.max_sellers - booth.scouts_attending.length);
  }

  function sellerName(seller: Seller) {
    const first = seller.preferred_name?.trim() || seller.first_name;
    return seller.last_initial ? `${first} ${seller.last_initial}.` : first;
  }

  function attendingNames(booth: Booth) {
    return booth.scouts_attending.map((id) => {
      const seller = data.value?.sellers.find((seller) => seller.id === id);
      return seller ? sellerName(seller) : 'Unknown seller';
    });
  }

  async function load(season: number, version: number) {
    loading.value = true;
    try {
      const { data: result, error } = await client.rpc(
        'get_public_booth_signup',
        {
          p_season: season,
        },
      );
      if (error?.code === 'P0001') {
        if (version === generation) data.value = null;
        return version === generation;
      }
      if (error) throw error;
      const parsed = parseData(result);
      if (version !== generation) return false;
      data.value = parsed;
      if (
        sellerId.value !== null &&
        !parsed?.sellers.some((s) => s.id === sellerId.value)
      ) {
        sellerId.value = null;
      }
      return true;
    } catch {
      if (version === generation) {
        data.value = null;
        errorMessage.value = 'Unable to load booth signups. Please try again.';
      }
      return false;
    } finally {
      if (version === generation) loading.value = false;
    }
  }

  watch(
    seasonId,
    (season) => {
      const version = ++generation;
      data.value = null;
      sellerId.value = null;
      selectedBooths.value = [];
      errorMessage.value = '';
      successMessage.value = '';
      loading.value = false;
      saving.value = false;
      if (season !== null) void load(season, version);
    },
    { immediate: true },
  );
  watch(sellerId, () => {
    selectedBooths.value = [];
    successMessage.value = '';
  });

  async function save() {
    const season = seasonId.value;
    const seller = sellerId.value;
    if (season === null || seller === null || saving.value || !data.value)
      return;
    const ids = [...new Set(selectedBooths.value)].filter((id) =>
      data.value?.booths.some(
        (booth) =>
          booth.id === id &&
          !booth.scouts_attending.includes(seller) &&
          remaining(booth) !== 0,
      ),
    );
    if (!ids.length) return;
    const version = generation;
    saving.value = true;
    errorMessage.value = '';
    successMessage.value = '';
    try {
      const { error } = await client.rpc('save_public_booth_signups', {
        p_season: season,
        p_seller: seller,
        p_booth_ids: ids,
      });
      if (error) throw error;
      if (version !== generation) return;
      selectedBooths.value = [];
      if (
        (await load(season, version)) &&
        version === generation &&
        data.value
      ) {
        successMessage.value = 'Signups saved.';
      }
    } catch {
      if (version !== generation) return;
      selectedBooths.value = [];
      await load(season, version);
      if (version === generation) {
        errorMessage.value =
          'Unable to save signups. A booth may have filled or signups may no longer be published. Please review the latest availability and try again.';
      }
    } finally {
      if (version === generation) saving.value = false;
    }
  }
</script>

<template>
  <main class="min-h-screen bg-surface-50 dark:bg-surface-950 p-4 sm:p-8">
    <div class="card mx-auto max-w-3xl">
      <h1 class="text-2xl font-semibold mb-4">Booth Signups</h1>
      <p v-if="seasonId === null">A valid season link is required.</p>
      <p v-else-if="loading && !data">Loading booth signups...</p>
      <p v-if="errorMessage" role="alert" class="text-red-600 mb-4">
        {{ errorMessage }}
      </p>
      <p v-if="successMessage" role="status" class="mb-4">
        {{ successMessage }}
      </p>
      <template v-if="seasonId !== null && !loading && !data && !errorMessage">
        <p>Booth signups are not available for this season.</p>
      </template>
      <template v-if="data">
        <label for="seller" class="block font-medium mb-2">Select a girl</label>
        <select
          id="seller"
          v-model="sellerId"
          :disabled="saving || loading"
          class="w-full border rounded p-2 mb-6"
        >
          <option :value="null">Choose a girl</option>
          <option
            v-for="seller in data.sellers"
            :key="seller.id"
            :value="seller.id"
          >
            {{ sellerName(seller) }}
          </option>
        </select>
        <p v-if="!data.sellers.length">No girls are available for signup.</p>
        <template v-if="sellerId !== null">
          <p v-if="!data.booths.length">There are no booth sales available.</p>
          <ul class="space-y-4">
            <li
              v-for="booth in data.booths"
              :key="booth.id"
              class="border rounded p-4"
            >
              <h2 class="font-semibold">{{ booth.location }}</h2>
              <p>
                {{ formatDate(booth.sale_date) }}
                <span v-if="booth.start_time">
                  · {{ formatTime(booth.start_time) }}</span
                >
                <span v-if="booth.end_time">
                  – {{ formatTime(booth.end_time) }}</span
                >
              </p>
              <p>
                Girls attending:
                {{ attendingNames(booth).join(', ') || 'None yet' }}
              </p>
              <p>
                {{
                  remaining(booth) === null
                    ? 'Unlimited spots'
                    : `${remaining(booth)} spots remaining`
                }}
              </p>
              <p
                v-if="booth.scouts_attending.includes(sellerId)"
                class="font-medium"
              >
                Already signed up
              </p>
              <p v-else-if="remaining(booth) === 0" class="font-medium">Full</p>
              <label v-else class="flex items-center gap-2 mt-2">
                <input
                  v-model="selectedBooths"
                  type="checkbox"
                  :value="booth.id"
                  :disabled="saving || loading"
                />
                Sign up
              </label>
            </li>
          </ul>
          <button
            type="button"
            class="mt-6 rounded bg-primary px-4 py-2 text-white disabled:opacity-50"
            :disabled="!selectedBooths.length || saving || loading"
            @click="save"
          >
            {{ saving ? 'Saving...' : 'Save signups' }}
          </button>
        </template>
      </template>
    </div>
  </main>
</template>
