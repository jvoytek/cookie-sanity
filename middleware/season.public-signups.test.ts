import { describe, expect, it, vi } from 'vitest';

const check = vi.fn();
vi.stubGlobal('defineNuxtRouteMiddleware', (handler: unknown) => handler);
vi.stubGlobal('useSupabaseUser', () => ({ value: { id: 'user' } }));
vi.stubGlobal('useSeasonAccess', () => ({ check }));

const { default: middleware } = await import('./season.global');

describe('public booth signup season access', () => {
  it('does not redirect a signed-in user without a season', async () => {
    check.mockResolvedValue(false);
    await middleware({ path: '/booth-signups' } as never, {} as never);
    expect(check).not.toHaveBeenCalled();
    expect(navigateTo).not.toHaveBeenCalled();
  });

  it('allows invitation recipients without a season', async () => {
    check.mockClear();
    await middleware({ path: '/invitation/token' } as never, {} as never);
    expect(check).not.toHaveBeenCalled();
    expect(navigateTo).not.toHaveBeenCalled();
  });
});
