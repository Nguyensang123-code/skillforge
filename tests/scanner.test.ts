// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { scanManifest } from '../src/core/scanner';

describe('scanManifest', () => {
  it('detects Next.js, Prisma, Stripe, Tailwind, and Vitest from package.json and recommends matching modules', () => {
    const pkgJson = JSON.stringify({
      name: '@acme/cloud-billing',
      scripts: {
        dev: 'next dev',
        build: 'next build',
        test: 'vitest run',
        lint: 'next lint'
      },
      dependencies: {
        next: '^15.1.0',
        react: '^19.0.0',
        '@prisma/client': '^6.0.0',
        stripe: '^17.0.0'
      },
      devDependencies: {
        typescript: '^5.6.0',
        tailwindcss: '^3.4.0',
        vitest: '^2.1.0',
        '@playwright/test': '^1.49.0'
      }
    });

    const res = scanManifest(pkgJson);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.projectName).toBe('@acme/cloud-billing');
      expect(res.stackId).toBe('ts-react-vite');
      expect(res.commands.test).toBe('npm test');
      expect(res.detectedTech).toEqual(
        expect.arrayContaining(['Next.js', 'React', 'TypeScript', 'Prisma', 'Stripe', 'Tailwind CSS', 'Vitest'])
      );
      expect(res.recommendedModules).toEqual(
        expect.arrayContaining([
          'nextjs-app-router',
          'prisma-supabase-db',
          'stripe-billing',
          'tailwind-design-tokens',
          'playwright-e2e',
          'strict-tdd'
        ])
      );
    }
  });

  it('detects Python FastAPI and pytest from pyproject.toml', () => {
    const pyproject = `
[project]
name = "neural-api"
version = "0.2.0"
dependencies = [
  "fastapi>=0.115.0",
  "pydantic>=2.9.0",
  "openai>=1.55.0"
]

[project.optional-dependencies]
dev = ["pytest>=8.3.0", "ruff>=0.8.0"]
`;
    const res = scanManifest(pyproject);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.projectName).toBe('neural-api');
      expect(res.stackId).toBe('python-fastapi');
      expect(res.detectedTech).toEqual(expect.arrayContaining(['FastAPI', 'Pytest', 'LLM / AI SDK']));
      expect(res.recommendedModules).toContain('python-async-typing');
      expect(res.recommendedModules).toContain('rag-llm-evals');
    }
  });

  it('handles standard PEP 517 pyproject.toml starting with [build-system] and Cargo workspaces', () => {
    const pep517 = `[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[project]
name = "uv-agent"
dependencies = ["fastapi>=0.115.0"]
`;
    const pyRes = scanManifest(pep517);
    expect(pyRes.ok).toBe(true);
    if (pyRes.ok) {
      expect(pyRes.projectName).toBe('uv-agent');
      expect(pyRes.stackId).toBe('python-fastapi');
    }

    const cargoWorkspace = `[workspace]
members = ["crates/core"]

[package]
name = "workspace-root"
version = "0.1.0"
`;
    const rsRes = scanManifest(cargoWorkspace);
    expect(rsRes.ok).toBe(true);
    if (rsRes.ok) {
      expect(rsRes.projectName).toBe('workspace-root');
    }
  });

  it('detects Rust crate from Cargo.toml', () => {
    const cargo = `
[package]
name = "orb-engine"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "1", features = ["full"] }
`;
    const res = scanManifest(cargo);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.projectName).toBe('orb-engine');
      expect(res.commands.test).toBe('cargo test');
      expect(res.detectedTech).toContain('Rust');
      expect(res.recommendedModules).toContain('rust-safety-perf');
    }
  });

  it('returns { ok: false } cleanly on empty strings, invalid JSON, or JSON primitives', () => {
    expect(scanManifest('   ').ok).toBe(false);
    expect(scanManifest('{ broken json').ok).toBe(false);
    expect(scanManifest('"just-a-string"').ok).toBe(false);
    expect(scanManifest('12345').ok).toBe(false);
  });
});
