import { getStackById } from './catalog';
import type { ManifestScanResult, ProjectCommands } from './types';

function cleanLine(s: string): string {
  return s.replace(/[\r\n\t]+/g, ' ').trim();
}

function dedupe(items: string[]): string[] {
  return [...new Set(items)];
}

function scanPackageJson(raw: string): ManifestScanResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON syntax in package.json. Check trailing commas or missing braces.'
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Expected a JSON object representing package.json.'
    };
  }

  const pkg = parsed as {
    name?: unknown;
    scripts?: Record<string, unknown>;
    dependencies?: Record<string, unknown>;
    devDependencies?: Record<string, unknown>;
    peerDependencies?: Record<string, unknown>;
  };

  const allDeps = new Set<string>([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {})
  ]);

  const has = (...names: string[]) => names.some((n) => allDeps.has(n));
  const hasPrefix = (prefix: string) => [...allDeps].some((d) => d.startsWith(prefix));

  const detectedTech: string[] = [];
  const recommendedModules: string[] = ['concise-diffs', 'no-unasked-deps', 'verify-before-done'];

  let stackId = 'clean-general';

  const isReactOrUi = has('react', 'next', 'vue', 'svelte', 'astro', 'solid-js');
  const isNodeBackend = has(
    'express',
    'fastify',
    'hono',
    '@nestjs/core',
    'koa',
    '@trpc/server'
  );

  if (isReactOrUi) {
    stackId = 'ts-react-vite';
  } else if (isNodeBackend) {
    stackId = 'node-ts-api';
  } else if (has('vite')) {
    stackId = 'vanilla-web';
  }

  if (has('next')) {
    detectedTech.push('Next.js');
    recommendedModules.push('nextjs-app-router', 'cwv-performance');
  }
  if (has('react')) {
    detectedTech.push('React');
    recommendedModules.push('a11y-wcag');
  }
  if (has('react-native', 'expo')) {
    detectedTech.push('Expo / React Native');
    recommendedModules.push('react-native-expo');
  }
  if (has('typescript') || hasPrefix('@types/')) {
    detectedTech.push('TypeScript');
    recommendedModules.push('typed-interfaces');
  }
  if (has('tailwindcss', '@tailwindcss/vite')) {
    detectedTech.push('Tailwind CSS');
    recommendedModules.push('tailwind-design-tokens');
  }
  if (has('prisma', '@prisma/client', 'drizzle-orm', '@supabase/supabase-js', 'pg', 'mongoose')) {
    detectedTech.push(has('prisma', '@prisma/client') ? 'Prisma' : 'Database / ORM');
    recommendedModules.push('prisma-supabase-db', 'owasp-security');
  }
  if (has('stripe', '@lemonsqueezy/lemonsqueezy.js')) {
    detectedTech.push('Stripe');
    recommendedModules.push('stripe-billing', 'owasp-security');
  }
  if (has('vitest', 'jest', 'mocha')) {
    detectedTech.push(has('vitest') ? 'Vitest' : 'Jest');
    recommendedModules.push('strict-tdd');
  }
  if (has('@playwright/test', 'playwright', 'cypress')) {
    detectedTech.push('Playwright');
    recommendedModules.push('playwright-e2e');
  }
  if (has('three', 'phaser', 'pixi.js', 'babylonjs')) {
    detectedTech.push('WebGL / Game Engine');
    recommendedModules.push('webgl-60fps-game');
  }
  if (has('openai', '@anthropic-ai/sdk', '@google/genai', 'ai', 'langchain')) {
    detectedTech.push('LLM / AI SDK');
    recommendedModules.push('rag-llm-evals');
  }
  if (has('turbo', 'nx', 'lerna')) {
    detectedTech.push('Monorepo');
    recommendedModules.push('monorepo-boundaries');
  }

  const stack = getStackById(stackId);
  const scripts = pkg.scripts ?? {};
  const commands: ProjectCommands = {
    install: 'npm install',
    dev: typeof scripts.dev === 'string' ? 'npm run dev' : stack.defaultCommands.dev,
    test: typeof scripts.test === 'string' ? 'npm test' : stack.defaultCommands.test,
    build: typeof scripts.build === 'string' ? 'npm run build' : stack.defaultCommands.build,
    lint:
      typeof scripts.lint === 'string'
        ? 'npm run lint'
        : typeof scripts.typecheck === 'string'
          ? 'npm run typecheck'
          : stack.defaultCommands.lint
  };

  const projectName =
    typeof pkg.name === 'string' && cleanLine(pkg.name) ? cleanLine(pkg.name) : 'my-app';

  return {
    ok: true,
    projectName,
    stackId,
    detectedTech: detectedTech.length > 0 ? dedupe(detectedTech) : ['Node.js'],
    commands,
    recommendedModules: dedupe([...stack.defaultModules, ...recommendedModules])
  };
}

function scanCargoToml(raw: string): ManifestScanResult {
  const nameMatch = raw.match(/^\s*name\s*=\s*"([^"]+)"/m);
  const projectName = nameMatch ? cleanLine(nameMatch[1]) : 'rust-crate';
  const detectedTech = ['Rust'];
  const recommendedModules = [
    'concise-diffs',
    'no-unasked-deps',
    'verify-before-done',
    'typed-interfaces',
    'rust-safety-perf'
  ];

  if (/\b(?:tokio|axum|actix-web|reqwest)\b/i.test(raw)) {
    detectedTech.push('Async Tokio');
    recommendedModules.push('owasp-security');
  }

  return {
    ok: true,
    projectName,
    stackId: 'clean-general',
    detectedTech,
    commands: {
      install: 'cargo fetch',
      dev: 'cargo run',
      test: 'cargo test',
      build: 'cargo build --release',
      lint: 'cargo clippy -- -D warnings'
    },
    recommendedModules: dedupe(recommendedModules)
  };
}

function scanPyprojectToml(raw: string): ManifestScanResult {
  const nameMatch = raw.match(/^\s*name\s*=\s*"([^"]+)"/m);
  const projectName = nameMatch ? cleanLine(nameMatch[1]) : 'python-service';
  const lower = raw.toLowerCase();

  const detectedTech = ['Python'];
  const recommendedModules = [
    'concise-diffs',
    'no-unasked-deps',
    'verify-before-done',
    'python-async-typing'
  ];

  if (lower.includes('fastapi')) {
    detectedTech.push('FastAPI');
    recommendedModules.push('owasp-security');
  }
  if (lower.includes('pytest')) {
    detectedTech.push('Pytest');
    recommendedModules.push('strict-tdd');
  }
  if (
    lower.includes('openai') ||
    lower.includes('anthropic') ||
    lower.includes('google-genai') ||
    lower.includes('langchain')
  ) {
    detectedTech.push('LLM / AI SDK');
    recommendedModules.push('rag-llm-evals');
  }

  const stack = getStackById('python-fastapi');
  return {
    ok: true,
    projectName,
    stackId: 'python-fastapi',
    detectedTech: dedupe(detectedTech),
    commands: { ...stack.defaultCommands },
    recommendedModules: dedupe(recommendedModules)
  };
}

export function scanManifest(rawContent: string): ManifestScanResult {
  const trimmed = rawContent.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Paste the contents of package.json, pyproject.toml, or Cargo.toml first.'
    };
  }

  if (trimmed.startsWith('{')) {
    return scanPackageJson(trimmed);
  }

  if (/^\[(?:project|tool\.poetry|build-system)\]/im.test(trimmed)) {
    return scanPyprojectToml(trimmed);
  }

  if (/^\[(?:package|workspace)\]/im.test(trimmed)) {
    return scanCargoToml(trimmed);
  }

  // Final attempt as JSON to catch malformed JSON or primitive JSON inputs cleanly
  return scanPackageJson(trimmed);
}
