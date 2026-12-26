import { beforeEach, describe, expect, it } from 'vitest';
import { mountSkillForgeApp, resetSkillForgeStorageForTests } from '../src/ui/app';

describe('mountSkillForgeApp studio UI', () => {
  beforeEach(() => {
    resetSkillForgeStorageForTests();
    if (typeof localStorage !== 'undefined' && typeof localStorage?.clear === 'function') {
      localStorage.clear();
    }
    document.body.innerHTML = '<div id="app"></div>';

    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function () {
        this.setAttribute('open', '');
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function () {
        this.removeAttribute('open');
      };
    }
  });

  it('renders 5 agent format tabs, live token audit score, and cross-link to RepoLaunch', () => {
    const root = document.getElementById('app')!;
    mountSkillForgeApp(root);

    const preview = root.querySelector<HTMLElement>('[data-role="code-preview"]')!;
    const scoreEl = root.querySelector<HTMLElement>('[data-role="audit-score"]')!;
    const crossLink = root.querySelector<HTMLAnchorElement>('[data-role="repolaunch-link"]')!;

    expect(preview.textContent).toContain('# AGENTS.md');
    expect(Number(scoreEl.textContent)).toBeGreaterThanOrEqual(85);
    expect(crossLink.href).toContain('nguyensang123-code.github.io/repolaunch');

    const cursorTab = root.querySelector<HTMLButtonElement>('[data-format-tab="cursor-mdc"]')!;
    cursorTab.click();
    expect(preview.textContent).toContain('alwaysApply: true');

    const installInput = root.querySelector<HTMLInputElement>('[data-cmd="install"]')!;
    expect(installInput).not.toBeNull();
    installInput.value = 'pnpm install --frozen-lockfile';
    installInput.dispatchEvent(new Event('input', { bubbles: true }));
    expect(preview.textContent).toContain('pnpm install --frozen-lockfile');
  });

  it('scans pasted package.json in #scan-dialog and updates project name and commands', () => {
    const root = document.getElementById('app')!;
    mountSkillForgeApp(root);

    root.querySelector<HTMLButtonElement>('[data-role="open-scan-btn"]')!.click();
    const scanDialog = root.querySelector<HTMLDialogElement>('#scan-dialog')!;
    expect(scanDialog.hasAttribute('open')).toBe(true);

    const textarea = scanDialog.querySelector<HTMLTextAreaElement>('[data-role="scan-textarea"]')!;
    textarea.value = JSON.stringify({
      name: 'nova-payments',
      scripts: { test: 'vitest run', build: 'vite build' },
      dependencies: { next: '15.0.0', react: '19.0.0', stripe: '17.0.0' }
    });
    scanDialog
      .querySelector<HTMLFormElement>('[data-role="scan-form"]')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    const preview = root.querySelector<HTMLElement>('[data-role="code-preview"]')!;
    expect(preview.textContent).toContain('nova-payments');
  });

  it('gates Pro modules and 5-format .ZIP bundle behind the $15 modal and unlocks with SF-PRO key', async () => {
    const root = document.getElementById('app')!;
    mountSkillForgeApp(root);

    const zipBtn = root.querySelector<HTMLButtonElement>('[data-role="download-zip-btn"]')!;
    const proDialog = root.querySelector<HTMLDialogElement>('#pro-dialog')!;

    zipBtn.click();
    expect(proDialog.hasAttribute('open')).toBe(true);
    expect(proDialog.textContent).toContain('$15');

    const keyInput = proDialog.querySelector<HTMLInputElement>('[data-role="license-input"]')!;
    keyInput.value = 'SF-PRO-2026-VIP1-7788';
    proDialog
      .querySelector<HTMLFormElement>('[data-role="license-form"]')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await new Promise((r) => setTimeout(r, 20));

    // Select OWASP Security Pro module and enable white-label toggle
    const owaspBtn = root.querySelector<HTMLButtonElement>('[data-module-id="owasp-security"]')!;
    owaspBtn.click();

    const watermarkToggle = root.querySelector<HTMLInputElement>('[data-role="watermark-toggle"]')!;
    expect(watermarkToggle.disabled).toBe(false);
    watermarkToggle.checked = true;
    watermarkToggle.dispatchEvent(new Event('change', { bubbles: true }));

    const preview = root.querySelector<HTMLElement>('[data-role="code-preview"]')!;
    expect(preview.textContent).toContain('Use parameterized queries exclusively');
    expect(preview.textContent).not.toContain('Forged with SkillForge');
  });
});
