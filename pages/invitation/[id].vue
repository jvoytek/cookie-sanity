<script setup lang="ts">
  import type { Database } from '@/types/supabase';

  definePageMeta({ layout: 'login' });

  const route = useRoute();
  const client = useSupabaseClient<Database>();
  const user = useSupabaseUser();
  const invalidateSeasonAccess = useInvalidateSeasonAccess();
  const invitation = ref<{
    season_id: number;
    troop_number: string;
    year: number;
    first_name: string;
    last_name: string;
  } | null>(null);
  const loading = ref(true);
  const saving = ref(false);
  const errorMessage = ref('');
  const success = ref(false);
  const id = typeof route.params.id === 'string' ? route.params.id : '';
  const validId =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  async function acceptInvitation() {
    if (saving.value || !invitation.value || !user.value) return;
    saving.value = true;
    errorMessage.value = '';
    try {
      const { data, error } = await client.rpc(
        'redeem_collaborator_invitation',
        { invitation_id: id },
      );
      if (error) throw error;
      invalidateSeasonAccess();
      const profileStore = useProfileStore();
      const seasonsStore = useSeasonsStore();
      await profileStore.fetchProfile();
      const season = seasonsStore.allSeasons.find((item) => item.id === data);
      if (season) {
        seasonsStore.currentSeason = season;
        await profileStore.saveCurrentSeasonInProfile();
        await profileStore.fetchProfile();
      }
      success.value = true;
    } catch (error) {
      errorMessage.value =
        (error as Error).message || 'Unable to accept this invitation.';
    } finally {
      saving.value = false;
    }
  }

  onMounted(async () => {
    if (!validId) {
      errorMessage.value = 'This invitation is invalid or no longer available.';
      loading.value = false;
      return;
    }
    try {
      const { data, error } = await client.rpc('get_collaborator_invitation', {
        invitation_id: id,
      });
      if (error) throw error;
      invitation.value = data?.[0] ?? null;
      if (!invitation.value) {
        errorMessage.value =
          'This invitation is invalid or no longer available.';
      } else if (route.query.authenticated === '1' && user.value) {
        let startedHere = false;
        try {
          const pending = JSON.parse(
            localStorage.getItem('pending-collaborator-invitation') || 'null',
          );
          startedHere =
            pending?.id === id &&
            typeof pending.createdAt === 'number' &&
            Date.now() - pending.createdAt >= 0 &&
            Date.now() - pending.createdAt < 24 * 60 * 60 * 1000;
          if (startedHere) {
            localStorage.removeItem('pending-collaborator-invitation');
          }
        } catch {
          // A separate device or blocked storage requires manual acceptance.
        }
        if (startedHere) await acceptInvitation();
      }
    } catch (error) {
      errorMessage.value =
        (error as Error).message || 'Unable to load this invitation.';
    } finally {
      loading.value = false;
    }
  });
</script>

<template>
  <div class="min-h-screen flex justify-center items-center p-6">
    <div class="card w-full max-w-xl">
      <h1 class="text-2xl font-semibold mb-4">Collaborator Invitation</h1>
      <p v-if="loading">Loading invitation...</p>
      <template v-else-if="success">
        <p>You are now a collaborator on this season.</p>
        <NuxtLink to="/">Continue to Cookie Sanity</NuxtLink>
      </template>
      <template v-else>
        <Message v-if="errorMessage" severity="error">{{
          errorMessage
        }}</Message>
        <template v-if="invitation">
          <p class="mb-4">
            {{ invitation.first_name }} {{ invitation.last_name }}, you have
            been invited to collaborate on troop {{ invitation.troop_number }}'s
            {{ invitation.year }} season.
          </p>
          <template v-if="user">
            <p class="mb-4">
              Would you like to connect your account to this season?
            </p>
            <Button
              label="Accept Invitation"
              :loading="saving"
              :disabled="saving"
              @click="acceptInvitation"
            />
          </template>
          <template v-else>
            <p class="mb-4">
              Sign in or create an account to accept this invitation and join
              this season.
            </p>
            <AuthForm :invitation-id="id" />
          </template>
        </template>
      </template>
    </div>
  </div>
</template>
