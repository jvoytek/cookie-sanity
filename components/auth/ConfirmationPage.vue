<script setup lang="ts">
  const user = useSupabaseUser();
  const route = useRoute();

  watch(
    user,
    async () => {
      if (user.value) {
        await useProfileStore().fetchProfile(); // Ensure profile is loaded before redirecting
        const invitation = route.query.invitation;
        if (
          typeof invitation === 'string' &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            invitation,
          )
        ) {
          await navigateTo(`/invitation/${invitation}?authenticated=1`);
        } else {
          await navigateTo('/');
        }
      }
    },
    { immediate: true },
  );
</script>

<template>
  <div>Waiting for login...</div>
</template>
