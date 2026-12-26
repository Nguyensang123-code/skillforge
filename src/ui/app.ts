import { auditCompiledContent } from '../core/auditor';
import { RULE_MODULES, STARTER_STACKS, getStackById } from '../core/catalog';
import { compileAgentFiles } from '../core/compiler';
import {
  PRO_CONFIG,
  canExportZipBundle,
  canRemoveWatermark,
  canUseModule,
  verifyLicenseKey
} from '../core/pro';
import { scanManifest } from '../core/scanner';
import type { AgentFormatId, ForgeConfig, ProState, RuleCategory } from '../core/types';
import { createZipArchive } from '../core/zip';

const STORAGE_PRO_KEY = 'skillforge_pro_state_v1';
const memoryStorage = new Map<string, string>();

function safeStorageGet(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage?.getItem === 'function') {
      return localStorage.getItem(key);
    }
  } catch {
    // Fall back to memory map
  }
  return memoryStorage.get(key) ?? null;
}

function safeStorageSet(key: string, value: string): void {
  memoryStorage.set(key, value);
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage?.setItem === 'function') {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage errors
  }
}

export function resetSkillForgeStorageForTests(): void {
  memoryStorage.clear();
}

function loadProState(): ProState {
  try {
    const raw = safeStorageGet(STORAGE_PRO_KEY);
    if (!raw) return { unlocked: false, licenseKey: null };
    const parsed = JSON.parse(raw) as ProState;
    if (typeof parsed.unlocked === 'boolean') return parsed;
  } catch {
    // Ignore malformed data
  }
  return { unlocked: false, licenseKey: null };
}

function saveProState(state: ProState): void {
  safeStorageSet(STORAGE_PRO_KEY, JSON.stringify(state));
}

function attachDialogLightDismissFallback(dialog: HTMLDialogElement): void {
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountSkillForgeApp(root: HTMLElement): void {
  const defaultStack = STARTER_STACKS[0];
  let proState: ProState = loadProState();
  let hideWatermark = false;
  let activeFormat: AgentFormatId = 'agents-md';
  let activeCategory: 'all' | RuleCategory = 'all';

  let config: ForgeConfig = {
    projectName: 'my-saas-app',
    projectSummary: defaultStack.summary,
    stackId: defaultStack.id,
    enabledModuleIds: [...defaultStack.defaultModules],
    commands: { ...defaultStack.defaultCommands },
    customRules: ''
  };

  root.innerHTML = `
    <div class="studio-shell">
      <header class="topbar">
        <div class="brand">
          <span>⚒️ SkillForge</span>
          <span class="brand-badge" data-role="tier-indicator">OPEN CORE</span>
        </div>

        <div class="topbar-actions">
          <button type="button" class="btn-ui" data-role="open-scan-btn">📂 Scan package.json / Manifest</button>
          <button type="button" class="btn-ui btn-pro-ui" data-role="open-pro-btn">Unlock Pro ($${PRO_CONFIG.priceUsd})</button>
        </div>
      </header>

      <div class="subbar">
        <span>Compile 1 source of truth into <strong>AGENTS.md</strong>, <strong>CLAUDE.md</strong>, <strong>Cursor</strong>, <strong>Copilot</strong> &amp; <strong>SKILL.md</strong></span>
        <a
          class="cross-link"
          href="${PRO_CONFIG.repoLaunchUrl}"
          target="_blank"
          rel="noopener noreferrer"
          data-role="repolaunch-link"
        >⚡ Need a GitHub Landing Page? Try RepoLaunch ↗</a>
        <span class="status-msg" data-role="status-msg" aria-live="polite">Ready</span>
      </div>

      <div class="workspace">
        <aside class="sidebar">
          <section>
            <div class="section-heading">1. Starter Stack Profile (6 Free)</div>
            <div class="stacks-grid" data-role="stacks-grid"></div>
          </section>

          <section>
            <div class="section-heading">2. Project Context &amp; CLI Commands</div>
            <div class="field-group">
              <label class="field-label" for="sf-name">Project Name</label>
              <input id="sf-name" class="field-input" type="text" data-field="projectName" />
            </div>
            <div class="field-group">
              <label class="field-label" for="sf-summary">Architecture Summary</label>
              <input id="sf-summary" class="field-input" type="text" data-field="projectSummary" />
            </div>
            <div class="field-group">
              <label class="field-label" for="sf-cmd-install">Install Command</label>
              <input id="sf-cmd-install" class="field-input" type="text" data-cmd="install" />
            </div>
            <div class="cmd-grid">
              <div class="field-group">
                <label class="field-label" for="sf-cmd-test">Test Command</label>
                <input id="sf-cmd-test" class="field-input" type="text" data-cmd="test" />
              </div>
              <div class="field-group">
                <label class="field-label" for="sf-cmd-build">Build Command</label>
                <input id="sf-cmd-build" class="field-input" type="text" data-cmd="build" />
              </div>
              <div class="field-group">
                <label class="field-label" for="sf-cmd-dev">Dev Command</label>
                <input id="sf-cmd-dev" class="field-input" type="text" data-cmd="dev" />
              </div>
              <div class="field-group">
                <label class="field-label" for="sf-cmd-lint">Lint / Typecheck</label>
                <input id="sf-cmd-lint" class="field-input" type="text" data-cmd="lint" />
              </div>
            </div>
          </section>

          <section>
            <div class="section-heading">3. Guardrail Modules (4 Free • 18 Pro)</div>
            <div class="filter-pills" data-role="category-filters"></div>
            <div class="modules-list" data-role="modules-list"></div>
          </section>

          <section>
            <div class="section-heading">4. Custom Repository Rules</div>
            <textarea
              class="field-textarea"
              data-field="customRules"
              placeholder="- Put domain logic in src/core/&#10;- Never commit secrets or .env files"
              aria-label="Custom Repository Rules"
            ></textarea>
          </section>

          <section>
            <div class="section-heading">5. White-Label Output</div>
            <label class="watermark-row">
              <span>Remove "Forged with SkillForge" footer <strong style="color:#fbbf24">(PRO)</strong></span>
              <input type="checkbox" data-role="watermark-toggle" />
            </label>
          </section>
        </aside>

        <main class="preview-stage">
          <div class="audit-bar">
            <div class="score-cluster">
              <div class="score-ring"><span data-role="audit-score">100</span>/100</div>
              <div>
                <div style="font-weight:700; font-size:0.9rem;" data-role="audit-headline">Optimal Token Budget</div>
                <div class="audit-meta" data-role="audit-detail"></div>
              </div>
            </div>
            <div class="audit-meta" data-role="active-count"></div>
          </div>

          <div class="stage-toolbar">
            <div class="tab-group" data-role="format-tabs">
              <button type="button" class="tab-btn is-active" data-format-tab="agents-md">AGENTS.md</button>
              <button type="button" class="tab-btn" data-format-tab="claude-md">CLAUDE.md</button>
              <button type="button" class="tab-btn" data-format-tab="cursor-mdc">Cursor (.mdc)</button>
              <button type="button" class="tab-btn" data-format-tab="copilot-md">Copilot</button>
              <button type="button" class="tab-btn" data-format-tab="skill-md">SKILL.md</button>
            </div>

            <div class="topbar-actions">
              <button type="button" class="btn-ui" data-role="copy-file-btn">Copy File</button>
              <button type="button" class="btn-ui" data-role="download-file-btn">Download File</button>
              <button type="button" class="btn-ui btn-primary-ui" data-role="download-zip-btn">Download All 5 Formats (.ZIP • PRO)</button>
            </div>
          </div>

          <div class="code-shell">
            <div class="code-header">
              <span data-role="active-filename">AGENTS.md</span>
              <span data-role="token-badge">~0 tokens</span>
            </div>
            <pre class="code-preview" data-role="code-preview"></pre>
          </div>
        </main>
      </div>

      <dialog id="scan-dialog" closedby="any" aria-labelledby="scan-dialog-title">
        <div class="dialog-header">
          <h1 id="scan-dialog-title">Auto-Detect Stack from Manifest</h1>
          <form method="dialog">
            <button type="submit" class="btn-ui" aria-label="Close scan dialog">✕</button>
          </form>
        </div>
        <p style="font-size:0.86rem; color:var(--sf-muted);">
          Paste your <code>package.json</code>, <code>pyproject.toml</code>, or <code>Cargo.toml</code>. SkillForge runs 100% locally in your browser to pre-select matching commands and guardrail modules.
        </p>
        <form data-role="scan-form" style="display:flex; flex-direction:column; gap:0.6rem;">
          <textarea
            class="field-textarea"
            rows="9"
            data-role="scan-textarea"
            placeholder='{"name": "my-app", "dependencies": {"next": "^15.0.0"}}'
            aria-label="Project manifest contents"
            autofocus
          ></textarea>
          <p class="dialog-error" data-role="scan-error" aria-live="polite"></p>
          <button type="submit" class="btn-ui btn-primary-ui">Analyze &amp; Apply Stack</button>
        </form>
      </dialog>

      <dialog id="pro-dialog" closedby="any" aria-labelledby="pro-dialog-title">
        <div class="dialog-header">
          <h1 id="pro-dialog-title">Unlock SkillForge Pro — $${PRO_CONFIG.priceUsd} Lifetime</h1>
          <form method="dialog">
            <button type="submit" class="btn-ui" aria-label="Close Pro dialog">✕</button>
          </form>
        </div>
        <ul class="pro-perks">
          <li>Unlock all 18 commercial Deep-Dive Rule Packs (OWASP Security, Strict TDD, Next.js RSC, Prisma/Supabase, Stripe Webhooks, 60FPS WebGL, WCAG A11y, Rust, LLM Evals &amp; more)</li>
          <li>1-Click Multi-Agent .ZIP Pack (AGENTS.md + CLAUDE.md + .cursor/rules + Copilot + SKILL.md in exact directory paths)</li>
          <li>White-label export — remove "Forged with SkillForge" footer for client &amp; enterprise repos</li>
          <li>Pay once ($${PRO_CONFIG.priceUsd}), use forever — zero monthly subscriptions</li>
        </ul>
        <a
          class="btn-ui btn-pro-ui"
          href="${PRO_CONFIG.checkoutUrl}"
          target="_blank"
          rel="noopener noreferrer"
          data-role="checkout-link"
        >Get Lifetime License Key ($${PRO_CONFIG.priceUsd}) ↗</a>
        <form data-role="license-form" style="display:flex; flex-direction:column; gap:0.55rem;">
          <label class="field-label" for="sf-key-input">Already have a license? Enter key below</label>
          <div style="display:flex; gap:0.5rem;">
            <input
              id="sf-key-input"
              class="field-input"
              type="text"
              data-role="license-input"
              placeholder="SF-PRO-XXXX-XXXX-XXXX"
              autofocus
            />
            <button type="submit" class="btn-ui btn-primary-ui">Activate</button>
          </div>
          <p class="dialog-error" data-role="license-error" aria-live="polite"></p>
        </form>
      </dialog>
    </div>
  `;

  const statusEl = root.querySelector<HTMLElement>('[data-role="status-msg"]')!;
  const tierBadge = root.querySelector<HTMLElement>('[data-role="tier-indicator"]')!;
  const openProBtn = root.querySelector<HTMLButtonElement>('[data-role="open-pro-btn"]')!;
  const scanDialog = root.querySelector<HTMLDialogElement>('#scan-dialog')!;
  const proDialog = root.querySelector<HTMLDialogElement>('#pro-dialog')!;
  const stacksGrid = root.querySelector<HTMLElement>('[data-role="stacks-grid"]')!;
  const categoryFilters = root.querySelector<HTMLElement>('[data-role="category-filters"]')!;
  const modulesList = root.querySelector<HTMLElement>('[data-role="modules-list"]')!;
  const nameInput = root.querySelector<HTMLInputElement>('[data-field="projectName"]')!;
  const summaryInput = root.querySelector<HTMLInputElement>('[data-field="projectSummary"]')!;
  const customTextarea = root.querySelector<HTMLTextAreaElement>('[data-field="customRules"]')!;
  const watermarkToggle = root.querySelector<HTMLInputElement>('[data-role="watermark-toggle"]')!;
  const auditScoreEl = root.querySelector<HTMLElement>('[data-role="audit-score"]')!;
  const auditHeadlineEl = root.querySelector<HTMLElement>('[data-role="audit-headline"]')!;
  const auditDetailEl = root.querySelector<HTMLElement>('[data-role="audit-detail"]')!;
  const activeCountEl = root.querySelector<HTMLElement>('[data-role="active-count"]')!;
  const activeFilenameEl = root.querySelector<HTMLElement>('[data-role="active-filename"]')!;
  const tokenBadgeEl = root.querySelector<HTMLElement>('[data-role="token-badge"]')!;
  const codePreviewEl = root.querySelector<HTMLElement>('[data-role="code-preview"]')!;

  attachDialogLightDismissFallback(scanDialog);
  attachDialogLightDismissFallback(proDialog);

  function setStatus(msg: string, isError = false): void {
    statusEl.textContent = msg;
    statusEl.classList.toggle('is-error', isError);
  }

  function openProModal(): void {
    proDialog.showModal();
  }

  function syncFormInputs(): void {
    nameInput.value = config.projectName;
    summaryInput.value = config.projectSummary;
    customTextarea.value = config.customRules;
    root.querySelectorAll<HTMLInputElement>('[data-cmd]').forEach((inp) => {
      const key = inp.dataset.cmd as keyof ForgeConfig['commands'];
      inp.value = config.commands[key] ?? '';
    });
  }

  function renderStacks(): void {
    stacksGrid.replaceChildren();
    for (const stack of STARTER_STACKS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `stack-card${config.stackId === stack.id ? ' is-active' : ''}`;
      btn.dataset.stackId = stack.id;

      const top = document.createElement('div');
      top.className = 'card-top-row';

      const title = document.createElement('span');
      title.className = 'card-title';
      title.textContent = stack.name;

      const pill = document.createElement('span');
      pill.className = 'tier-pill tier-free';
      pill.textContent = stack.badge;

      top.append(title, pill);
      btn.appendChild(top);

      btn.addEventListener('click', () => {
        const next = getStackById(stack.id);
        config.stackId = next.id;
        config.projectSummary = next.summary;
        config.commands = { ...next.defaultCommands };
        for (const mId of next.defaultModules) {
          if (!config.enabledModuleIds.includes(mId)) {
            config.enabledModuleIds.push(mId);
          }
        }
        syncFormInputs();
        renderStacks();
        renderModules();
        refreshCompiledOutput();
      });

      stacksGrid.appendChild(btn);
    }
  }

  const CATEGORIES: { id: 'all' | RuleCategory; label: string }[] = [
    { id: 'all', label: 'All (22)' },
    { id: 'core', label: 'Core' },
    { id: 'security', label: 'Security' },
    { id: 'testing', label: 'Testing' },
    { id: 'architecture', label: 'Architecture' },
    { id: 'saas', label: 'SaaS / AI' },
    { id: 'performance', label: 'Performance' }
  ];

  function renderCategoryPills(): void {
    categoryFilters.replaceChildren();
    for (const cat of CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `filter-pill${activeCategory === cat.id ? ' is-active' : ''}`;
      btn.textContent = cat.label;
      btn.addEventListener('click', () => {
        activeCategory = cat.id;
        renderCategoryPills();
        renderModules();
      });
      categoryFilters.appendChild(btn);
    }
  }

  function renderModules(): void {
    modulesList.replaceChildren();
    const filtered = RULE_MODULES.filter(
      (m) => activeCategory === 'all' || m.category === activeCategory
    );

    for (const mod of filtered) {
      const unlocked = canUseModule(mod, proState);
      const isSelected = unlocked && config.enabledModuleIds.includes(mod.id);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `module-card${isSelected ? ' is-active' : ''}`;
      btn.dataset.moduleId = mod.id;

      const top = document.createElement('div');
      top.className = 'card-top-row';

      const title = document.createElement('span');
      title.className = 'card-title';
      title.textContent = `${isSelected ? '✓ ' : ''}${mod.name}`;

      const pill = document.createElement('span');
      pill.className = `tier-pill ${mod.proOnly ? 'tier-pro' : 'tier-free'}`;
      pill.textContent = mod.proOnly ? (proState.unlocked ? 'PRO' : 'PRO 🔒') : 'FREE';

      top.append(title, pill);

      const desc = document.createElement('span');
      desc.className = 'card-desc';
      desc.textContent = mod.summary;

      btn.append(top, desc);
      btn.addEventListener('click', () => {
        if (!canUseModule(mod, proState)) {
          openProModal();
          return;
        }
        const idx = config.enabledModuleIds.indexOf(mod.id);
        if (idx >= 0) {
          config.enabledModuleIds.splice(idx, 1);
        } else {
          config.enabledModuleIds.push(mod.id);
        }
        renderModules();
        refreshCompiledOutput();
      });

      modulesList.appendChild(btn);
    }
  }

  function syncProUi(): void {
    const canHide = canRemoveWatermark(proState);
    watermarkToggle.disabled = !canHide;
    if (!canHide) {
      hideWatermark = false;
      watermarkToggle.checked = false;
    }
    tierBadge.textContent = proState.unlocked ? 'PRO UNLOCKED' : 'OPEN CORE';
    openProBtn.textContent = proState.unlocked
      ? 'Pro Active ✓'
      : `Unlock Pro ($${PRO_CONFIG.priceUsd})`;
    renderModules();
  }

  function refreshCompiledOutput(): void {
    const files = compileAgentFiles(config, { pro: proState, hideWatermark });
    const current = files.find((f) => f.formatId === activeFormat) ?? files[0];

    activeFilenameEl.textContent = current.filename;
    codePreviewEl.textContent = current.content;

    const audit = auditCompiledContent(current.content, config);
    auditScoreEl.textContent = String(audit.score);
    auditScoreEl.parentElement?.classList.toggle('is-warn', audit.score < 85);

    const statusLabel =
      audit.status === 'optimal'
        ? 'Optimal Context Footprint'
        : audit.status === 'moderate'
          ? 'Moderate Context Footprint'
          : 'Heavy Context — Risk of Token Bloat';
    auditHeadlineEl.textContent = `${statusLabel} (~${audit.tokens} tokens)`;
    auditDetailEl.textContent =
      audit.warnings.length > 0 ? `⚠ ${audit.warnings[0]}` : audit.tips[0] || '';
    tokenBadgeEl.textContent = `~${audit.tokens} tokens`;

    const activeAccessibleCount = RULE_MODULES.filter(
      (m) => config.enabledModuleIds.includes(m.id) && canUseModule(m, proState)
    ).length;
    activeCountEl.textContent = `${activeAccessibleCount} active guardrail modules • 5 formats synced`;
  }

  // Form bindings
  nameInput.addEventListener('input', () => {
    config.projectName = nameInput.value;
    refreshCompiledOutput();
  });
  summaryInput.addEventListener('input', () => {
    config.projectSummary = summaryInput.value;
    refreshCompiledOutput();
  });
  customTextarea.addEventListener('input', () => {
    config.customRules = customTextarea.value;
    refreshCompiledOutput();
  });
  root.querySelectorAll<HTMLInputElement>('[data-cmd]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const key = inp.dataset.cmd as keyof ForgeConfig['commands'];
      config.commands[key] = inp.value;
      refreshCompiledOutput();
    });
  });

  watermarkToggle.addEventListener('change', () => {
    if (!canRemoveWatermark(proState)) {
      watermarkToggle.checked = false;
      openProModal();
      return;
    }
    hideWatermark = watermarkToggle.checked;
    refreshCompiledOutput();
  });

  // Format tab buttons
  root.querySelectorAll<HTMLButtonElement>('[data-format-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFormat = (btn.dataset.formatTab as AgentFormatId) || 'agents-md';
      root
        .querySelectorAll<HTMLButtonElement>('[data-format-tab]')
        .forEach((b) => b.classList.toggle('is-active', b === btn));
      refreshCompiledOutput();
    });
  });

  // Copy & Download actions
  root.querySelector<HTMLButtonElement>('[data-role="copy-file-btn"]')!.addEventListener('click', () => {
    const files = compileAgentFiles(config, { pro: proState, hideWatermark });
    const current = files.find((f) => f.formatId === activeFormat) ?? files[0];
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(current.content).catch(() => {});
    }
    setStatus(`Copied ${current.filename} to clipboard!`);
  });

  root.querySelector<HTMLButtonElement>('[data-role="download-file-btn"]')!.addEventListener('click', () => {
    const files = compileAgentFiles(config, { pro: proState, hideWatermark });
    const current = files.find((f) => f.formatId === activeFormat) ?? files[0];
    const baseName = current.filename.split('/').pop() || 'AGENTS.md';
    triggerDownload(new Blob([current.content], { type: 'text/markdown;charset=utf-8' }), baseName);
    setStatus(`Downloaded ${baseName}`);
  });

  root.querySelector<HTMLButtonElement>('[data-role="download-zip-btn"]')!.addEventListener('click', () => {
    if (!canExportZipBundle(proState)) {
      openProModal();
      return;
    }
    const files = compileAgentFiles(config, { pro: proState, hideWatermark });
    const zipBytes = createZipArchive(
      files.map((f) => ({ path: f.filename, content: f.content }))
    );
    const slug = config.projectName.trim().replace(/[^a-zA-Z0-9_-]+/g, '-') || 'skillforge';
    triggerDownload(
      new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' }),
      `${slug}-agent-pack.zip`
    );
    setStatus('Exported 5-format Multi-Agent .ZIP bundle!');
  });

  // Manifest Scanner modal
  root.querySelector<HTMLButtonElement>('[data-role="open-scan-btn"]')!.addEventListener('click', () => {
    scanDialog.showModal();
  });

  const scanForm = scanDialog.querySelector<HTMLFormElement>('[data-role="scan-form"]')!;
  const scanTextarea = scanDialog.querySelector<HTMLTextAreaElement>('[data-role="scan-textarea"]')!;
  const scanError = scanDialog.querySelector<HTMLElement>('[data-role="scan-error"]')!;

  scanForm.addEventListener('submit', (e) => {
    e.preventDefault();
    scanError.textContent = '';
    const res = scanManifest(scanTextarea.value);
    if (!res.ok) {
      scanError.textContent = res.error;
      return;
    }
    const stack = getStackById(res.stackId);
    config.projectName = res.projectName;
    config.stackId = stack.id;
    config.projectSummary = `${res.detectedTech.join(', ')} — ${stack.summary}`;
    config.commands = { ...res.commands };
    config.enabledModuleIds = [...res.recommendedModules];

    syncFormInputs();
    renderStacks();
    renderModules();
    refreshCompiledOutput();
    scanDialog.close();

    const lockedRecommended = res.recommendedModules.filter((id) => {
      const mod = RULE_MODULES.find((m) => m.id === id);
      return mod && !canUseModule(mod, proState);
    });
    const note =
      lockedRecommended.length > 0
        ? ` (${lockedRecommended.length} matching Pro packs ready to unlock)`
        : '';
    setStatus(`Detected ${res.detectedTech.join(', ')} for ${res.projectName}${note}`);
  });

  // Pro License activation modal
  openProBtn.addEventListener('click', openProModal);

  const licenseForm = proDialog.querySelector<HTMLFormElement>('[data-role="license-form"]')!;
  const licenseInput = proDialog.querySelector<HTMLInputElement>('[data-role="license-input"]')!;
  const licenseError = proDialog.querySelector<HTMLElement>('[data-role="license-error"]')!;

  licenseForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    licenseError.textContent = '';
    const rawKey = licenseInput.value.trim();
    const res = await verifyLicenseKey(rawKey);
    if (!res.valid) {
      licenseError.textContent = res.reason || 'Invalid license key.';
      return;
    }
    proState = { unlocked: true, licenseKey: rawKey.toUpperCase() };
    saveProState(proState);
    syncProUi();
    refreshCompiledOutput();
    proDialog.close();
    setStatus('SkillForge Pro unlocked! All 18 Deep-Dive packs & .ZIP export enabled.');
  });

  // Initial mount
  syncFormInputs();
  renderStacks();
  renderCategoryPills();
  syncProUi();
  refreshCompiledOutput();
}
