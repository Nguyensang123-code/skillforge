# SkillForge — Design Specification

**Date:** 2026-12-26  
**Project Directory:** `C:\Users\Admin\.gemini\antigravity\scratch\skillforge`  
**Distribution & Monetization Model:** Open-Core GitHub Project (`Nguyensang123-code/skillforge`) + One-Time Pro Unlock (\$15 via Gumroad)

## 1. Intent & Why

AI coding agents (Claude Code, Cursor, GitHub Copilot, Codex, Antigravity) perform dramatically better when a repository ships crisp, token-efficient project rule files (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, `skills/*/SKILL.md`). Yet writing, syncing, and auditing these files across multiple tools is tedious, and bloated rules waste thousands of tokens on every turn.

**SkillForge** is a 100% browser-based studio that lets developers pick a stack (or paste their `package.json` / `pyproject.toml` / `Cargo.toml`), compose modular coding guardrails, audit token budget & rule quality (`0–100`), preview all 5 agent formats live, and export ready-to-commit files.

For the creator:
- **Built-in GitHub viral loop:** Every Free file exported ends with `# Forged with SkillForge — https://github.com/Nguyensang123-code/skillforge`. When developers commit `AGENTS.md` or `CLAUDE.md` to public repositories, that attribution lives inside their repo and drives organic discovery and GitHub Stars.
- **\$0/month operating cost:** Pure client-side static web app hosted free on GitHub Pages (`https://nguyensang123-code.github.io/skillforge/`), with zero backend LLM API costs.
- **\$15 One-Time Pro Upgrade:** Unlocks 18 commercial deep-dive rule packs, 1-click Multi-Agent `.zip` bundle export (all 5 tool formats with exact folder paths), and white-label attribution removal.
- **Ecosystem Cross-Promotion:** Cross-links directly to the creator's sister tool **RepoLaunch** (`https://nguyensang123-code.github.io/repolaunch/`).

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Provide 6 Free Starter Stacks (`ts-react-vite`, `node-ts-api`, `python-fastapi`, `go-service`, `vanilla-web`, `clean-general`), 4 Free Core Behavior Modules, and 18 Pro Commercial Rule Modules (`proOnly: true`).
- Provide a client-side **Manifest Scanner** (`package.json`, `pyproject.toml`, `Cargo.toml`) that auto-detects frameworks, test runners, styling, databases, and commands (`build`, `test`, `lint`) to pre-configure the studio.
- Compile the active configuration into 5 target formats:
  1. `AGENTS.md`
  2. `CLAUDE.md`
  3. `.cursor/rules/project.mdc` (with valid YAML frontmatter `description`, `globs`, `alwaysApply`)
  4. `.github/copilot-instructions.md`
  5. `skills/project-workflow/SKILL.md` (with valid YAML frontmatter `name`, `description`)
- Compute real-time **Token & Quality Audit** metrics: estimated token count, context budget tier (`optimal` `< 1500`, `moderate` `1500–3000`, `heavy` `> 3000`), quality score (`0–100`), and actionable warnings (missing verification commands, conflicting rules, or excessive token bloat).
- Enforce the **Open-Core (Free vs. \$15 Pro)** boundary:
  - **Free Tier:** 6 Starter Stacks + 4 Free behavior modules, Manifest Scanner auto-detection, live 5-format preview, single-file copy/download (includes `# Forged with SkillForge` attribution footer).
  - **Pro Tier (\$15):** Unlocks all 18 Pro Deep-Dive Modules, white-label toggle (removes attribution footer), and 1-click **Multi-Agent Pack `.zip` download** containing all 5 files in their exact repository directory structure.
- Include GitHub-ready open-source documentation (`README.md`, `LICENSE` MIT, `assets/banner.svg`, `.github/workflows/deploy.yml`).

### Non-Goals
- Server-side LLM calls, user accounts, databases, or paid cloud infrastructure.

### Anti-Goals
- Generating bloated 5,000-token walls of generic platitudes that degrade agent reasoning.
- Requiring external third-party ZIP libraries or heavy UI frameworks when pure TypeScript produces a smaller, faster, dependency-free bundle.
- Allowing unescaped user text to execute as HTML inside the Studio UI (`textContent` / programmatic DOM only).

## 3. Constraints

- **Runtime:** Node.js `>= 20` for build/test; static browser bundle (`ES2022`) with `base: './'` for GitHub Pages.
- **Dependencies:** Zero runtime npm dependencies; devDependencies limited to `typescript`, `vite`, `vitest`, and `jsdom`.
- **Pricing & License Format:** `PRO_CONFIG.priceUsd = 15`; offline license format `SF-PRO-XXXX-XXXX-XXXX` (`/^SF-PRO-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/`) plus optional Gumroad `/v2/licenses/verify` support.
- **Modern Web Standards:** Native `<dialog closedby="any">` modals with light-dismiss fallback, `[hidden] { display: none !important; }`, safe `localStorage` wrapper with in-memory `Map` fallback, and zero unsafe `innerHTML` sinks for user inputs.

## 4. Approaches Considered

1. **Approach A — Pure Client-Side Deterministic Rule Compiler & Manifest Scanner (Selected)**
   - *Trade-offs:* \$0 hosting forever, instant 0ms live previews, works offline, deterministic high-signal rules curated per framework, and built-in pure TypeScript `.zip` packager.
2. **Approach B — Backend API Calling Paid LLM to Rewrite Rules**
   - *Trade-offs:* Costs API money per visitor, vulnerable to prompt-abuse/rate-limit spikes on viral GitHub launches, slower UX. Rejected.
3. **Approach C — CLI-Only Generator**
   - *Trade-offs:* No visual token meter, live 5-format diffing, or frictionless Pro checkout modal. Rejected.

## 5. User-Decided Rules

- Product Direction: Option 2 (`SkillForge` — AI coding rule & `SKILL.md` generator/auditor for GitHub).
- Pro Price: **\$15** one-time Lifetime License on Gumroad.
