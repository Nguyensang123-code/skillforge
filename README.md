<p align="center">
  <img src="./assets/banner.svg" alt="SkillForge Studio Banner" width="100%" />
</p>

# ⚒️ SkillForge

> **Scan your project manifest, audit your token budget (`0–100`), and compile clean AI coding agent instructions across `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, and `SKILL.md` in seconds.**

[![Deploy to GitHub Pages](https://github.com/Nguyensang123-code/skillforge/actions/workflows/deploy.yml/badge.svg)](https://github.com/Nguyensang123-code/skillforge/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)

**Live Studio:** [https://nguyensang123-code.github.io/skillforge/](https://nguyensang123-code.github.io/skillforge/)

---

## ✨ Why SkillForge?

Modern AI coding agents perform dramatically better with concise, stack-aware repository guardrails — yet maintaining separate rule files across Claude Code, Cursor, GitHub Copilot, Codex, and Antigravity quickly gets out of sync, while bloated prompt dumps waste thousands of tokens on every turn.

**SkillForge** runs 100% in your browser with zero backend servers or API keys:
- **Smart Manifest Scanner:** Paste `package.json`, `pyproject.toml`, or `Cargo.toml` to auto-detect frameworks, test runners, ORMs, and CLI commands.
- **5-Format Single-Source Compiler:** Write or toggle rules once and preview `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, and `skills/project-workflow/SKILL.md` side by side.
- **Live Token & Quality Auditor:** Real-time estimated token gauge, context budget status (`Optimal` / `Moderate` / `Heavy`), and automated conflict/completeness checks (`0–100` score).
- **Zero-Dependency Static Bundle:** Built with pure TypeScript, Vite, and an in-browser binary PKZIP encoder (~15 KB gzipped).

## 🚀 Quick Start

```bash
git clone https://github.com/Nguyensang123-code/skillforge.git
cd skillforge
npm install
npm run dev
```

Run automated tests and static production build:

```bash
npm test
npm run build
```

## 🧩 Open-Core Tiers

| Tier | Included Capabilities |
| :--- | :--- |
| **Free (MIT Core)** | 6 Starter Stacks, 4 Core Behavior Modules, Smart Manifest Scanner, Token & Quality Auditor, live 5-format preview, and single-file copy/download. |
| **Pro Unlock ($15)** | All **18 Commercial Deep-Dive Rule Packs** (OWASP Security, Strict TDD, Next.js RSC, Prisma/Supabase RLS, Stripe Webhooks, 60FPS WebGL, WCAG A11y, Playwright, Rust, LLM Evals, Multi-Agent Orchestration & more), **1-Click Multi-Agent `.ZIP` Bundle** (all 5 formats in exact repo paths), and **White-Label Export**. |

## 🔗 Sister Project

Finished shipping your repository? Generate a matching product landing page and `1280×640` README social banner in 3 seconds with **[RepoLaunch](https://nguyensang123-code.github.io/repolaunch/)**.

## 📄 License

MIT © [Nguyensang123-code](https://github.com/Nguyensang123-code)
