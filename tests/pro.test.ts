// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  RULE_MODULES,
  STARTER_STACKS,
  getModuleById,
  getStackById
} from '../src/core/catalog';
import {
  PRO_CONFIG,
  canExportZipBundle,
  canRemoveWatermark,
  canUseModule,
  validateLicenseFormat,
  verifyLicenseKey
} from '../src/core/pro';
import type { ProState } from '../src/core/types';

describe('STARTER_STACKS and RULE_MODULES catalog', () => {
  it('defines 6 Free starter stacks, 4 Free core modules, and 18 Pro deep-dive modules', () => {
    expect(STARTER_STACKS).toHaveLength(6);
    expect(STARTER_STACKS.every((s) => !s.proOnly)).toBe(true);
    expect(getStackById('non-existent').id).toBe(STARTER_STACKS[0].id);

    const freeMods = RULE_MODULES.filter((m) => !m.proOnly);
    const proMods = RULE_MODULES.filter((m) => m.proOnly);
    expect(freeMods).toHaveLength(4);
    expect(proMods).toHaveLength(18);
    expect(getModuleById('owasp-security')?.proOnly).toBe(true);
  });
});

describe('SkillForge $15 Pro gates and license verifier', () => {
  const freeState: ProState = { unlocked: false, licenseKey: null };
  const proState: ProState = { unlocked: true, licenseKey: 'SF-PRO-2026-VIP1-7788' };

  it('sets Pro price to $15 and gates Pro modules, ZIP export, and white-label watermark', () => {
    expect(PRO_CONFIG.priceUsd).toBe(15);

    const freeMod = getModuleById('concise-diffs')!;
    const proMod = getModuleById('owasp-security')!;

    expect(canUseModule(freeMod, freeState)).toBe(true);
    expect(canUseModule(proMod, freeState)).toBe(false);
    expect(canExportZipBundle(freeState)).toBe(false);
    expect(canRemoveWatermark(freeState)).toBe(false);

    expect(canUseModule(proMod, proState)).toBe(true);
    expect(canExportZipBundle(proState)).toBe(true);
    expect(canRemoveWatermark(proState)).toBe(true);
  });

  it('verifies SF-PRO-XXXX-XXXX-XXXX offline keys and supports Gumroad API online verification', async () => {
    expect(validateLicenseFormat('SF-PRO-2026-VIP1-7788')).toBe(true);
    expect(validateLicenseFormat('RL-PRO-2026-VIP1-7788')).toBe(false);

    const okOffline = await verifyLicenseKey('sf-pro-2026-vip1-7788');
    expect(okOffline.valid).toBe(true);

    const badOffline = await verifyLicenseKey('bad-key');
    expect(badOffline.valid).toBe(false);

    const mockGumroad = vi.fn(async () =>
      new Response(JSON.stringify({ success: true, purchase: { refunded: false } }), {
        status: 200
      })
    );
    const okOnline = await verifyLicenseKey('GUMROAD-CUSTOM-KEY', {
      gumroadProductId: 'prod_skillforge_15',
      fetchImpl: mockGumroad as unknown as typeof fetch
    });
    expect(okOnline.valid).toBe(true);
    expect(mockGumroad).toHaveBeenCalledOnce();
  });
});
