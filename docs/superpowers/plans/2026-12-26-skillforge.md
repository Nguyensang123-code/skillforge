# SkillForge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build SkillForge, a zero-backend open-core web studio that scans project manifests, composes modular AI coding rules across 5 agent formats (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, `skills/project-workflow/SKILL.md`), audits token budget & rule quality, and monetizes via a \$15 Pro Lifetime License.

**Architecture:** Pure client-side TypeScript + Vite single-page web application tested with Vitest (`node` for core logic, `jsdom` for UI). Core domain logic is isolated in `src/core/` (catalog of 6 Free stacks + 4 Free modules + 18 Pro modules, manifest scanner, 5-format compiler, token/quality auditor, \$15 Pro license gate, and zero-dependency PKZIP builder), driven by an accessible DOM controller in `src/ui/app.ts`.

**Tech Stack:** TypeScript 5, Vite 5, Vitest + `jsdom`, native `<dialog>` UI, binary `Uint8Array` / `DataView` PKZIP store-mode encoder. Zero runtime npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-26-skillforge-design.md`

## Global Constraints

- Node.js `>= 20`; Vite static build (`base: './'`) outputting self-contained `dist/` for GitHub Pages.
- Zero runtime npm dependencies; devDependencies limited to `typescript`, `vite`, `vitest`, `jsdom`.
- `PRO_CONFIG.priceUsd` MUST equal `15`; offline license key regex `/^SF-PRO-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/`.
- Free Tier includes 6 Starter Stacks, 4 Free core modules, Manifest Scanner, Token/Quality Auditor, and single-file copy/download with `# Forged with SkillForge — https://github.com/Nguyensang123-code/skillforge` footer.
- Pro Tier (\$15) unlocks all 18 Pro Deep-Dive Modules, white-label watermark removal (`hideWatermark: true`), and 1-click Multi-Agent `.zip` export containing all 5 target files.
- Never write untrusted user/manifest strings to `innerHTML`; render preview code via `textContent` and sanitize YAML frontmatter strings against newline/quote breakage.

## Review Focus

1. Malformed or adversarial `package.json` / `pyproject.toml` / `Cargo.toml` pasted into Manifest Scanner (invalid JSON syntax, JSON primitive `"hello"`, empty string, or script commands containing newlines) -> `scanManifest` returns `{ ok: false, error }` for invalid/empty inputs without throwing, and strips control characters from detected scripts.
2. Project names or custom descriptions containing double quotes, colons, or newlines interpolated into YAML frontmatter of `.cursor/rules/project.mdc` and `skills/project-workflow/SKILL.md` -> `toYamlSafeString` normalizes newlines to spaces and JSON-quotes strings so frontmatter YAML never breaks agent parsers.
3. Free user passing `proOnly` module IDs or `hideWatermark: true` directly to `compileAgentFiles` -> compiler filters out locked `proOnly` modules and retains the `# Forged with SkillForge` attribution footer unless `pro.unlocked === true`.
4. Conflicting or bloated rule configurations (e.g., empty test/build commands, > 3,000 estimated tokens, or simultaneous `"minimal comments"` and `"document every line"` directives) -> `auditCompiledContent` lowers the 0–100 score, sets `status: 'heavy'` when `tokens > 3000`, and emits specific human-readable warnings.
5. Multi-Agent `.zip` archive generation with nested paths (`.cursor/rules/project.mdc`, `skills/project-workflow/SKILL.md`) and UTF-8 characters -> `createZipArchive` encodes UTF-8 filenames and payloads, computes accurate IEEE 802.3 CRC32 checksums, and writes valid Local File Headers (`0x04034b50`), Central Directory headers (`0x02014b50`), and End of Central Directory (`0x06054b50`).

---

### File Map

- `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` — Build/test configuration and HTML shell.
- `src/core/types.ts` — Domain types (`AgentFormatId`, `StarterStack`, `RuleModule`, `ForgeConfig`, `CompiledFile`, `AuditReport`, `ManifestScanResult`, `ProState`).
- `src/core/catalog.ts` — 6 Free Starter Stacks, 4 Free Core Modules, and 18 Pro Deep-Dive Commercial Modules.
- `src/core/pro.ts` + `tests/pro.test.ts` — \$15 Pro configuration, `SF-PRO-...` offline & Gumroad online license verifier, and feature gates.
- `src/core/scanner.ts` + `tests/scanner.test.ts` — Deterministic `package.json` / `pyproject.toml` / `Cargo.toml` analyzer.
- `src/core/compiler.ts` + `tests/compiler.test.ts` — Multi-format compiler (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, `skills/project-workflow/SKILL.md`) with YAML-safe frontmatter and Open-Core gating.
- `src/core/auditor.ts` + `tests/auditor.test.ts` — Token estimator, context budget classifier, and 0–100 rule quality scorer.
- `src/core/zip.ts` + `tests/zip.test.ts` — Dependency-free standard PKZIP (`STORE` mode + CRC32) archive builder.
- `src/styles/studio.css` — Responsive dark-mode Studio stylesheet with native `<dialog>` & `[hidden]` support.
- `src/ui/app.ts` + `src/main.ts` + `tests/app.test.ts` — Interactive Studio UI (stack/module pickers, manifest scan modal, live token/score meter, 5-format tabs, copy/download single file, Pro `.zip` bundle download, \$15 Pro modal, RepoLaunch cross-promo link).
- `assets/banner.svg`, `README.md`, `LICENSE`, `.github/workflows/deploy.yml` — Open-source launch kit & GitHub Pages workflow.

---

### Task 1: Project Scaffold, Catalog (6 Stacks + 22 Modules) & \$15 Pro Engine

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `src/core/types.ts`
- Create: `src/core/catalog.ts`
- Create: `src/core/pro.ts`
- Test: `tests/pro.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `src/core/types.ts`:
    - `AgentFormatId = 'agents-md' | 'claude-md' | 'cursor-mdc' | 'copilot-md' | 'skill-md'`
    - `StarterStack { id: string; name: string; badge: string; proOnly: boolean; summary: string; globs: string; defaultCommands: { install: string; dev: string; test: string; build: string; lint: string }; coreRules: string[]; defaultModules: string[] }`
    - `RuleModule { id: string; name: string; category: 'core' | 'security' | 'testing' | 'architecture' | 'saas' | 'performance'; proOnly: boolean; summary: string; rules: string[] }`
    - `ProState { unlocked: boolean; licenseKey: string | null }`
  - `src/core/catalog.ts`: `STARTER_STACKS`, `RULE_MODULES`, `getStackById(id: string): StarterStack`, `getModuleById(id: string): RuleModule | undefined`
  - `src/core/pro.ts`: `PRO_CONFIG` (`priceUsd: 15`), `validateLicenseFormat(key: string): boolean`, `verifyLicenseKey(key: string, options?: { gumroadProductId?: string; fetchImpl?: typeof fetch }): Promise<{ valid: boolean; reason?: string }>`, `canUseModule(mod: RuleModule, pro: ProState): boolean`, `canExportZipBundle(pro: ProState): boolean`, `canRemoveWatermark(pro: ProState): boolean`

- [ ] **Step 1: Scaffold config files, `src/core/types.ts`, and write failing tests in `tests/pro.test.ts`**

Assert:
1. `STARTER_STACKS` contains 6 Free stacks (`proOnly: false`).
2. `RULE_MODULES` contains 4 Free modules (`proOnly: false`) and 18 Pro modules (`proOnly: true`).
3. `PRO_CONFIG.priceUsd` is `15`.
4. Free `ProState` blocks `proOnly` modules, `.zip` bundle export, and watermark removal; Pro `ProState` unlocks all three.
5. `verifyLicenseKey` validates `SF-PRO-2026-ABCD-9999` case-insensitively offline and supports Gumroad `/v2/licenses/verify` when `gumroadProductId` is supplied.

- [ ] **Step 2: Install dependencies and run test to verify failure**

Run: `npm install && npx vitest run tests/pro.test.ts`
Expected: FAIL (missing `catalog.ts` / `pro.ts`).

- [ ] **Step 3: Implement `src/core/catalog.ts` and `src/core/pro.ts`**

Populate rich, practical engineering rules across all 6 Starter Stacks and 22 Rule Modules (4 Free + 18 Pro), and implement the \$15 Pro gates.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run tests/pro.test.ts`
Expected: PASS.

---

### Task 2: Smart Manifest Scanner (`package.json`, `pyproject.toml`, `Cargo.toml`)

**Files:**
- Modify: `src/core/types.ts`
- Create: `src/core/scanner.ts`
- Test: `tests/scanner.test.ts`

**Interfaces:**
- Consumes: `STARTER_STACKS`, `RULE_MODULES` from Task 1.
- Produces:
  - `src/core/types.ts`: `ManifestScanResult = { ok: true; projectName: string; stackId: string; detectedTech: string[]; commands: { install: string; dev: string; test: string; build: string; lint: string }; recommendedModules: string[] } | { ok: false; error: string }`
  - `src/core/scanner.ts`: `scanManifest(rawContent: string): ManifestScanResult`

- [ ] **Step 1: Write failing tests in `tests/scanner.test.ts`**

Assert:
1. Scanning a Next.js + Prisma + Stripe + Vitest + Tailwind `package.json` detects `projectName`, selects `ts-react-vite`, extracts `npm test` / `npm run build` scripts, lists detected tech (`Next.js`, `React`, `TypeScript`, `Tailwind CSS`, `Prisma`, `Stripe`, `Vitest`), and recommends matching modules (`nextjs-app-router`, `prisma-supabase-db`, `stripe-billing`, `strict-tdd`, `tailwind-design-tokens`).
2. Scanning a `pyproject.toml` with `fastapi` and `pytest` selects `python-fastapi`, detects `FastAPI` + `Pytest`, and sets `pytest` test command.
3. Scanning a `Cargo.toml` with `[package] name = "orb"` selects `clean-general` (with `cargo test` / `cargo build`) and detects `Rust`.
4. Invalid JSON (`"{ broken"`), JSON primitives (`"123"`), or empty whitespace return `{ ok: false, error }` without throwing.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/scanner.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `scanManifest` in `src/core/scanner.ts`**

Detect manifest format (`{` -> `package.json`, `[package]` -> `Cargo.toml`, `[project]` / `[tool.poetry]` -> `pyproject.toml`), sanitize control characters from extracted strings, and map dependencies to stack + rule module IDs.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run tests/scanner.test.ts`
Expected: PASS.

---

### Task 3: 5-Format Rule & `SKILL.md` Compiler + Token/Quality Auditor

**Files:**
- Modify: `src/core/types.ts`
- Create: `src/core/compiler.ts`
- Create: `src/core/auditor.ts`
- Test: `tests/compiler.test.ts`
- Test: `tests/auditor.test.ts`

**Interfaces:**
- Consumes: `StarterStack`, `RuleModule`, `ProState`, `AgentFormatId` from Task 1.
- Produces:
  - `src/core/types.ts`:
    - `ForgeConfig { projectName: string; projectSummary: string; stackId: string; enabledModuleIds: string[]; commands: { install: string; dev: string; test: string; build: string; lint: string }; customRules: string }`
    - `CompiledFile { formatId: AgentFormatId; label: string; filename: string; content: string }`
    - `AuditReport { tokens: number; score: number; status: 'optimal' | 'moderate' | 'heavy'; warnings: string[]; tips: string[] }`
  - `src/core/compiler.ts`:
    - `toYamlSafeString(raw: string): string`
    - `compileAgentFiles(config: ForgeConfig, options?: { pro?: ProState; hideWatermark?: boolean }): CompiledFile[]`
  - `src/core/auditor.ts`:
    - `estimateTokens(text: string): number`
    - `auditCompiledContent(content: string, config: ForgeConfig): AuditReport`

- [ ] **Step 1: Write failing tests in `tests/compiler.test.ts` and `tests/auditor.test.ts`**

Assert:
1. `compileAgentFiles` returns all 5 files (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, `skills/project-workflow/SKILL.md`).
2. `.cursor/rules/project.mdc` and `skills/project-workflow/SKILL.md` start with valid `---` YAML frontmatter even when `projectSummary` contains `:` or `"` or `\n`.
3. Free `ProState` excludes `proOnly` module rules even if listed in `enabledModuleIds` and keeps `# Forged with SkillForge` attribution; Pro `ProState` includes `proOnly` modules and honors `hideWatermark: true`.
4. `auditCompiledContent` returns `status: 'optimal'` and `score >= 85` for a well-formed config, flags missing `test`/`build` commands, flags contradictory custom rules, and sets `status: 'heavy'` when content exceeds 3,000 estimated tokens.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/compiler.test.ts tests/auditor.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/core/compiler.ts` and `src/core/auditor.ts`**

Implement clean, idiomatic formatting tailored to each of the 5 AI coding tools plus deterministic token estimation & quality scoring.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run tests/compiler.test.ts tests/auditor.test.ts`
Expected: PASS.

---

### Task 4: Dependency-Free PKZIP Multi-Agent Bundle Builder

**Files:**
- Create: `src/core/zip.ts`
- Test: `tests/zip.test.ts`

**Interfaces:**
- Consumes: `CompiledFile` from Task 3.
- Produces:
  - `src/core/zip.ts`:
    - `crc32(bytes: Uint8Array): number`
    - `createZipArchive(entries: { path: string; content: string }[]): Uint8Array`

- [ ] **Step 1: Write failing tests in `tests/zip.test.ts`**

Assert:
1. `crc32` of ASCII `"123456789"` equals the standard IEEE 802.3 check value `0xcbf43926`.
2. `createZipArchive` packing 5 nested UTF-8 files (`AGENTS.md`, `.cursor/rules/project.mdc`, `skills/project-workflow/SKILL.md`, etc.) starts with Local File Header signature `0x50, 0x4b, 0x03, 0x04`, contains Central Directory signature `0x50, 0x4b, 0x01, 0x02`, ends with EOCD signature `0x50, 0x4b, 0x05, 0x06` with entry count `5`, and embeds every filename and payload intact.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/zip.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `crc32` and `createZipArchive` in `src/core/zip.ts`**

Write standard STORE-mode (`compression = 0`, UTF-8 flag bit 11 = `0x0800`) PKZIP binary encoder using `TextEncoder`, `Uint8Array`, and `DataView`.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run tests/zip.test.ts`
Expected: PASS.

---

### Task 5: Interactive Studio Web UI, Launch Kit & Full Verification

**Files:**
- Create: `index.html`
- Create: `src/styles/studio.css`
- Create: `src/ui/app.ts`
- Create: `src/main.ts`
- Create: `assets/banner.svg`
- Create: `README.md`
- Create: `LICENSE`
- Create: `.github/workflows/deploy.yml`
- Test: `tests/app.test.ts`

**Interfaces:**
- Consumes: All modules from Tasks 1–4.
- Produces:
  - `src/ui/app.ts`: `mountSkillForgeApp(root: HTMLElement): void`
  - Production static bundle in `dist/` and GitHub Pages deployment workflow.

- [ ] **Step 1: Write failing UI integration tests in `tests/app.test.ts`**

Assert in `jsdom`:
1. Mounting `mountSkillForgeApp` renders default project, shows live Token & Quality Score, renders `AGENTS.md` preview via safe `textContent`, and switches tabs cleanly across all 5 formats (`.cursor/rules/project.mdc` shows `alwaysApply: true`).
2. Pasting a `package.json` with `fastapi`/`next` into `#scan-dialog` updates project name, commands, and preview content.
3. Clicking a `proOnly` module or `"Download All 5 Formats (.zip • PRO)"` while Free opens `#pro-dialog` showing **`$15`**; activating a valid key (`SF-PRO-2026-VIP1-7788`) unlocks all 18 Pro modules, enables white-label watermark removal, and enables `.zip` bundle export.
4. Top bar includes the cross-promotion link to `https://nguyensang123-code.github.io/repolaunch/`.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/app.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement Studio UI, `assets/banner.svg`, `README.md`, `LICENSE`, and `.github/workflows/deploy.yml`**

Apply Modern Web Guidance (`<dialog closedby="any">` + light-dismiss fallback, `[hidden] { display: none !important; }`, safe `localStorage` fallback, `textContent` code preview). Build crisp dark-mode developer UI with category pills, token gauge bar, and cross-link to RepoLaunch.

- [ ] **Step 4: Run full test suite and production build**

Run: `npm test && npm run build`
Expected: All 5 test suites PASS and `dist/` builds with zero TypeScript errors.
