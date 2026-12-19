/**
 * Global middleware to ensure a valid season exists before accessing pages
 * Redirects to /settings if no season is available
 */
export default defineNuxtRouteMiddleware(async (to) => {
  // Skip middleware for login, settings, troop-sanity, and other excluded routes
  const excludedRoutes = [
    '/login',
    '/confirm',
    '/request',
    '/settings',
    '/booth-signups',
  ];
  if (excludedRoutes.includes(to.path) || to.path.startsWith('/invitation/')) {
    return;
  }

  const user = useSupabaseUser();

  // If no user is logged in, skip the middleware
  if (!user.value) {
    return;
  }

  const hasSeasons = await useSeasonAccess().check();
  if (hasSeasons === false) {
    return navigateTo('/settings');
  }
});
