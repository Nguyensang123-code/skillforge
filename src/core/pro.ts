import type { ProState, RuleModule } from './types';

export const PRO_CONFIG = {
  priceUsd: 15,
  // Connected to official Gumroad storefront
  checkoutUrl: 'https://sangster343.gumroad.com/l/skillforge-pro',
  gumroadProductId: '',
  repoLaunchUrl: 'https://nguyensang123-code.github.io/repolaunch/',
  skillForgeRepoUrl: 'https://github.com/Nguyensang123-code/skillforge'
};

const OFFLINE_KEY_RE = /^SF-PRO-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

export function validateLicenseFormat(key: string): boolean {
  return OFFLINE_KEY_RE.test(key.trim().toUpperCase());
}

export interface VerifyLicenseOptions {
  gumroadProductId?: string;
  fetchImpl?: typeof fetch;
}

export async function verifyLicenseKey(
  key: string,
  options: VerifyLicenseOptions = {}
): Promise<{ valid: boolean; reason?: string }> {
  const normalized = key.trim();
  if (!normalized) {
    return { valid: false, reason: 'Please enter your license key.' };
  }

  const productId = options.gumroadProductId ?? PRO_CONFIG.gumroadProductId;
  if (productId) {
    const fetchFn = options.fetchImpl ?? globalThis.fetch;
    try {
      const body = new URLSearchParams({
        product_id: productId,
        license_key: normalized,
        increment_uses_count: 'false'
      });
      const resp = await fetchFn('https://api.gumroad.com/v2/licenses/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });
      if (!resp.ok) {
        return { valid: false, reason: 'License key could not be verified.' };
      }
      const data = (await resp.json()) as {
        success?: boolean;
        purchase?: { refunded?: boolean; chargebacked?: boolean };
      };
      if (data.success && !data.purchase?.refunded && !data.purchase?.chargebacked) {
        return { valid: true };
      }
      return { valid: false, reason: 'Invalid or refunded license key.' };
    } catch {
      return { valid: false, reason: 'Network error while verifying license key.' };
    }
  }

  if (validateLicenseFormat(normalized)) {
    return { valid: true };
  }

  return {
    valid: false,
    reason: 'Invalid format. Expected SF-PRO-XXXX-XXXX-XXXX.'
  };
}

export function canUseModule(mod: RuleModule, pro: ProState): boolean {
  if (!mod.proOnly) return true;
  return pro.unlocked;
}

export function canExportZipBundle(pro: ProState): boolean {
  return pro.unlocked;
}

export function canRemoveWatermark(pro: ProState): boolean {
  return pro.unlocked;
}
