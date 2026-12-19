<script setup lang="ts">
  interface Invitation {
    id: string;
    season_id: number;
    first_name: string;
    last_name: string;
    created_at: string;
    used_at: string | null;
    used_by: string | null;
  }

  const props = defineProps<{ seasonId: number }>();
  const supabase = useSupabaseClient();
  const notifications = useNotificationHelpers();
  const invitations = ref<Invitation[]>([]);
  const firstName = ref('');
  const lastName = ref('');
  const loading = ref(false);
  const saving = ref(false);
  const createVisible = ref(false);
  const selectedInvitation = ref<Invitation | null>(null);
  const deleteVisible = ref(false);
  let requestId = 0;

  const loadInvitations = async () => {
    const seasonId = props.seasonId;
    const request = ++requestId;
    loading.value = true;
    try {
      const { data, error } = await supabase
        .from('invitations')
        .select(
          'id, season_id, first_name, last_name, created_at, used_at, used_by',
        )
        .eq('season_id', seasonId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      if (request === requestId)
        invitations.value = (data ?? []) as Invitation[];
    } catch (error) {
      if (request === requestId) notifications.addError(error as Error);
    } finally {
      if (request === requestId) loading.value = false;
    }
  };

  onMounted(() => {
    watch(
      () => props.seasonId,
      () => {
        invitations.value = [];
        firstName.value = '';
        lastName.value = '';
        selectedInvitation.value = null;
        createVisible.value = false;
        deleteVisible.value = false;
        void loadInvitations();
      },
      { immediate: true },
    );
  });

  const createInvitation = async () => {
    const first = firstName.value.trim();
    const last = lastName.value.trim();
    if (!first || !last) {
      notifications.addError(new Error('Please enter a first and last name.'));
      return;
    }
    const seasonId = props.seasonId;
    saving.value = true;
    try {
      const { error } = await supabase.from('invitations').insert({
        season_id: seasonId,
        first_name: first,
        last_name: last,
      });
      if (error) throw error;
      notifications.addSuccess('Invitation created');
      if (props.seasonId === seasonId) {
        firstName.value = '';
        lastName.value = '';
        createVisible.value = false;
        await loadInvitations();
      }
    } catch (error) {
      notifications.addError(error as Error);
    } finally {
      saving.value = false;
    }
  };

  const copyInvitation = async (invitation: Invitation) => {
    const url = `${window.location.origin}/invitation/${invitation.id}`;
    const text = `Hi ${invitation.first_name}, please sign up or log in, then open this invitation to join our season: ${url}`;
    try {
      await navigator.clipboard.writeText(text);
      notifications.addSuccess('Invitation copied');
    } catch (error) {
      notifications.addError(error as Error);
    }
  };

  const confirmDelete = (invitation: Invitation) => {
    selectedInvitation.value = invitation;
    deleteVisible.value = true;
  };

  const deleteInvitation = async () => {
    const invitation = selectedInvitation.value;
    if (!invitation) return;
    saving.value = true;
    try {
      const { error } = await supabase
        .from('invitations')
        .delete()
        .eq('id', invitation.id)
        .eq('season_id', invitation.season_id);
      if (error) throw error;
      notifications.addSuccess('Invitation deleted');
      deleteVisible.value = false;
      selectedInvitation.value = null;
      if (props.seasonId === invitation.season_id) await loadInvitations();
    } catch (error) {
      notifications.addError(error as Error);
    } finally {
      saving.value = false;
    }
  };
</script>

<template>
  <section class="mt-8">
    <h5>Collaborator Invitations</h5>
    <p>
      Create a link to share with someone you want to invite to collaborate on
      this season. Links can only be used once.
    </p>
    <Button
      class="mb-4"
      icon="pi pi-plus"
      label="New Invitation"
      @click="createVisible = true"
    />

    <DataTable :value="invitations" data-key="id" :loading="loading">
      <template #empty>No invitations for this season.</template>
      <Column header="Name">
        <template #body="{ data }"
          >{{ data.first_name }} {{ data.last_name }}</template
        >
      </Column>
      <Column header="Created">
        <template #body="{ data }">{{
          new Date(data.created_at).toLocaleDateString()
        }}</template>
      </Column>
      <Column header="Status">
        <template #body="{ data }">{{
          data.used_at ? 'Used' : 'Active'
        }}</template>
      </Column>
      <Column header="Actions">
        <template #body="{ data }">
          <Button
            icon="pi pi-copy"
            v-if="!data.used_at"
            @click="copyInvitation(data)"
          />
          <Button
            icon="pi pi-trash"
            severity="danger"
            variant="outlined"
            @click="confirmDelete(data)"
          />
        </template>
      </Column>
    </DataTable>

    <Dialog
      v-model:visible="createVisible"
      header="New Invitation"
      :modal="true"
    >
      <form class="flex flex-col gap-4" @submit.prevent="createInvitation">
        <div>
          <label for="invitation-first-name" class="block mb-2"
            >First name</label
          >
          <InputText id="invitation-first-name" v-model="firstName" required />
        </div>
        <div>
          <label for="invitation-last-name" class="block mb-2">Last name</label>
          <InputText id="invitation-last-name" v-model="lastName" required />
        </div>
        <div class="flex gap-2">
          <Button
            type="button"
            label="Cancel"
            text
            @click="createVisible = false"
          />
          <Button type="submit" label="Create invitation" :disabled="saving" />
        </div>
      </form>
    </Dialog>

    <Dialog
      v-model:visible="deleteVisible"
      header="Delete invitation?"
      :modal="true"
    >
      <p>Delete this invitation? Its link will no longer work.</p>
      <template #footer>
        <Button label="Cancel" text @click="deleteVisible = false" />
        <Button
          label="Delete"
          severity="danger"
          :disabled="saving"
          @click="deleteInvitation"
        />
      </template>
    </Dialog>
  </section>
</template>
