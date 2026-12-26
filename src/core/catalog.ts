import type { RuleModule, StarterStack } from './types';

export const STARTER_STACKS: StarterStack[] = [
  {
    id: 'ts-react-vite',
    name: 'TypeScript + React / Next.js',
    badge: 'Frontend',
    proOnly: false,
    summary: 'Modern TypeScript UI components, state hooks, accessible DOM, and fast unit tests.',
    globs: '**/*.{ts,tsx,css}',
    defaultCommands: {
      install: 'npm install',
      dev: 'npm run dev',
      test: 'npm test',
      build: 'npm run build',
      lint: 'npm run lint'
    },
    coreRules: [
      'Use strict TypeScript types; avoid `any` and prefer discriminated unions for async UI states.',
      'Keep components focused on a single responsibility; extract pure data transformations into `src/core/` or hooks.',
      'Prefer native HTML semantics (`<button>`, `<dialog>`, `<form>`) before reaching for custom ARIA wrappers.'
    ],
    defaultModules: ['concise-diffs', 'verify-before-done', 'typed-interfaces']
  },
  {
    id: 'node-ts-api',
    name: 'Node.js + TypeScript API',
    badge: 'Backend',
    proOnly: false,
    summary: 'Typed REST/RPC handlers, schema validation at boundaries, and deterministic integration tests.',
    globs: '**/*.{ts,mts,json}',
    defaultCommands: {
      install: 'npm install',
      dev: 'npm run dev',
      test: 'npm test',
      build: 'npm run build',
      lint: 'npm run lint'
    },
    coreRules: [
      'Validate every external request body, query parameter, and environment variable at the entrypoint boundary.',
      'Return structured error codes and HTTP statuses; never leak raw stack traces or database secrets to clients.',
      'Keep business logic pure and decoupled from HTTP transport objects so unit tests run without spinning up ports.'
    ],
    defaultModules: ['concise-diffs', 'no-unasked-deps', 'verify-before-done']
  },
  {
    id: 'python-fastapi',
    name: 'Python 3.12 + FastAPI',
    badge: 'Python / AI',
    proOnly: false,
    summary: 'Type-annotated Python services with Pydantic v2 models, async I/O, and pytest.',
    globs: '**/*.{py,toml}',
    defaultCommands: {
      install: 'pip install -e ".[dev]"',
      dev: 'uvicorn app.main:app --reload',
      test: 'pytest -q',
      build: 'python -m compileall .',
      lint: 'ruff check .'
    },
    coreRules: [
      'Annotate all function signatures using Python 3.12+ built-in generics (`list[str]`, `dict[str, Any]`, `X | None`).',
      'Use Pydantic v2 `BaseModel` schemas for request/response validation and explicit `ConfigDict` settings.',
      'Never block the asyncio event loop with synchronous network or disk calls inside `async def` endpoints.'
    ],
    defaultModules: ['concise-diffs', 'no-unasked-deps', 'verify-before-done']
  },
  {
    id: 'go-service',
    name: 'Go Microservice & CLI',
    badge: 'Go',
    proOnly: false,
    summary: 'Idiomatic Go packages with explicit error wrapping, context propagation, and table-driven tests.',
    globs: '**/*.{go,mod}',
    defaultCommands: {
      install: 'go mod download',
      dev: 'go run ./cmd/...',
      test: 'go test ./...',
      build: 'go build ./...',
      lint: 'go vet ./...'
    },
    coreRules: [
      'Propagate `context.Context` as the first parameter on all I/O, RPC, and database functions.',
      'Wrap errors with context using `fmt.Errorf("doing x: %w", err)` and check sentinel/typed errors via `errors.Is`/`As`.',
      'Write table-driven tests (`t.Run`) covering happy paths, boundary inputs, and cancellation.'
    ],
    defaultModules: ['concise-diffs', 'no-unasked-deps', 'verify-before-done']
  },
  {
    id: 'vanilla-web',
    name: 'Zero-Dependency Web Studio',
    badge: 'Web / Vite',
    proOnly: false,
    summary: 'Lightweight TypeScript + Vite static web apps with Canvas/DOM APIs and Vitest.',
    globs: '**/*.{ts,html,css}',
    defaultCommands: {
      install: 'npm install',
      dev: 'npm run dev',
      test: 'npm test',
      build: 'npm run build',
      lint: 'npx tsc --noEmit'
    },
    coreRules: [
      'Keep runtime npm dependencies at zero unless explicitly approved; favor standard Web Platform APIs.',
      'Never interpolate untrusted strings into `innerHTML`; use `textContent` or explicit HTML entity escaping.',
      'Ensure static builds work under relative subpaths (`base: "./"`) for frictionless GitHub Pages hosting.'
    ],
    defaultModules: ['concise-diffs', 'no-unasked-deps', 'verify-before-done', 'typed-interfaces']
  },
  {
    id: 'clean-general',
    name: 'Universal Clean Codebase',
    badge: 'Polyglot',
    proOnly: false,
    summary: 'Language-agnostic engineering guardrails for architecture, minimal diffs, and verification.',
    globs: '**/*',
    defaultCommands: {
      install: 'npm install',
      dev: 'npm run dev',
      test: 'npm test',
      build: 'npm run build',
      lint: 'npm run lint'
    },
    coreRules: [
      'Read existing neighboring modules before editing to match naming, error handling, and directory conventions.',
      'Prefer small, composable functions with explicit inputs and outputs over deep inheritance hierarchies.',
      'Fix root causes rather than masking symptoms with broad `try/catch` blocks or skipped tests.'
    ],
    defaultModules: ['concise-diffs', 'no-unasked-deps', 'verify-before-done']
  }
];

export const RULE_MODULES: RuleModule[] = [
  // 4 FREE CORE MODULES
  {
    id: 'concise-diffs',
    name: 'Minimal Surgical Diffs',
    category: 'core',
    proOnly: false,
    summary: 'Prevent unrelated refactors, formatting churn, and over-engineered abstractions.',
    rules: [
      'Touch only the files and lines required to solve the requested task; do not reformat unrelated code.',
      'Avoid premature abstractions or config flags for single-use logic (YAGNI).'
    ]
  },
  {
    id: 'no-unasked-deps',
    name: 'Dependency Discipline',
    category: 'core',
    proOnly: false,
    summary: 'Forbid adding new third-party packages without explicit justification.',
    rules: [
      'Do not install new runtime dependencies when the standard library or existing project packages suffice.',
      'Before adding any package, state why built-in APIs cannot solve it cleanly.'
    ]
  },
  {
    id: 'verify-before-done',
    name: 'Evidence-First Completion Gate',
    category: 'testing',
    proOnly: false,
    summary: 'Require fresh test and build command output before claiming a task is finished.',
    rules: [
      'Run the project test and build commands and verify exit code 0 before reporting completion.',
      'Never claim tests pass based on inspection alone; include concrete verification output.'
    ]
  },
  {
    id: 'typed-interfaces',
    name: 'Explicit Boundary Contracts',
    category: 'architecture',
    proOnly: false,
    summary: 'Enforce clear module interfaces and narrow data types across file boundaries.',
    rules: [
      'Define explicit exported interfaces/types for module inputs and return values before implementation.',
      'Return typed result unions (`{ ok: true; data } | { ok: false; error }`) for expected recoverable failures.'
    ]
  },

  // 18 PRO COMMERCIAL DEEP-DIVE MODULES ($15 UNLOCK)
  {
    id: 'owasp-security',
    name: 'OWASP XSS, Injection & Auth Guardrails',
    category: 'security',
    proOnly: true,
    summary: 'Prevent DOM XSS, SQL/command injection, SSRF, and secret leakage.',
    rules: [
      'Escape `&`, `<`, `>`, `"`, and `\'` on all untrusted strings rendered to HTML, and restrict external URLs to `http(s)://`.',
      'Use parameterized queries exclusively; never concatenate user input into SQL, shell commands, or `eval`.',
      'Never hardcode API keys, tokens, or credentials in source files, tests, or logs.'
    ]
  },
  {
    id: 'strict-tdd',
    name: 'Strict Red-Green-Refactor TDD',
    category: 'testing',
    proOnly: true,
    summary: 'Write failing behavior tests before production code on every feature and bugfix.',
    rules: [
      'Write a focused failing test reproducing the target behavior or bug before writing production code.',
      'Run the test first to confirm it fails for the expected reason, then write the minimal code to pass.',
      'Assert on real observable outputs rather than mocking internal implementation details.'
    ]
  },
  {
    id: 'nextjs-app-router',
    name: 'Next.js App Router & RSC Boundaries',
    category: 'architecture',
    proOnly: true,
    summary: 'Server Components by default, narrow `"use client"` leaves, and safe Server Actions.',
    rules: [
      'Default to React Server Components; push `"use client"` down to the smallest interactive leaf nodes.',
      'Authenticate and validate payloads inside every Server Action and Route Handler — treat them as public HTTP endpoints.',
      'Avoid serializing large objects or secrets across Server-to-Client component props.'
    ]
  },
  {
    id: 'prisma-supabase-db',
    name: 'Zero-Downtime SQL, Prisma & RLS Safety',
    category: 'saas',
    proOnly: true,
    summary: 'Safe migrations, N+1 query prevention, transactions, and Row-Level Security.',
    rules: [
      'Design backward-compatible expand/contract database migrations; never drop active columns without a transition step.',
      'Eliminate N+1 queries with explicit `select`/`include` batches and index every foreign key and filter column.',
      'Wrap multi-write state transitions in atomic database transactions and enforce tenant scoping on every query.'
    ]
  },
  {
    id: 'stripe-billing',
    name: 'Idempotent Webhooks & Payment Safety',
    category: 'saas',
    proOnly: true,
    summary: 'Verify webhook signatures, enforce idempotency keys, and prevent race conditions.',
    rules: [
      'Verify raw webhook payload cryptographic signatures before parsing or mutating billing state.',
      'Make webhook handlers idempotent by recording processed event IDs inside the same database transaction.',
      'Treat server-side entitlement state as the single source of truth; never trust client-supplied price or tier flags.'
    ]
  },
  {
    id: 'cwv-performance',
    name: 'Core Web Vitals & Bundle Budgets',
    category: 'performance',
    proOnly: true,
    summary: 'Optimize LCP, INP, CLS, code-splitting, and zero-layout-shift media.',
    rules: [
      'Set explicit `width`/`height` or `aspect-ratio` on images, canvases, and embeds to keep CLS at 0.',
      'Lazy-load non-critical dialogs, heavy charts, and offscreen routes via dynamic `import()`.',
      'Keep main-thread interaction handlers under 50ms (INP); batch DOM reads before DOM writes.'
    ]
  },
  {
    id: 'webgl-60fps-game',
    name: '60FPS Canvas / WebGL Loop & Pooling',
    category: 'performance',
    proOnly: true,
    summary: 'Frame-rate independent `dt` physics, zero-GC hot loops, and object pooling.',
    rules: [
      'Pre-allocate and pool projectiles, particles, and vectors; never allocate objects per-entity inside `requestAnimationFrame`.',
      'Multiply all movement and timers by clamped delta-time (`Math.min(dt, 0.05)`) for deterministic 60/120Hz behavior.',
      'Pause simulation and mute Web Audio automatically on tab `visibilitychange` or ad overlays.'
    ]
  },
  {
    id: 'a11y-wcag',
    name: 'WCAG 2.2 AA & Native Top-Layer UI',
    category: 'architecture',
    proOnly: true,
    summary: 'Native `<dialog>`/`popover`, keyboard navigation, focus containment, and contrast.',
    rules: [
      'Use native `<dialog>` opened via `showModal()` with `aria-labelledby` and visible close controls instead of custom focus traps.',
      'Ensure every interactive control is keyboard-reachable with visible `:focus-visible` outlines and >= 4.5:1 text contrast.',
      'Pair icon-only buttons and inputs with clear `aria-label` or associated `<label>` elements.'
    ]
  },
  {
    id: 'tailwind-design-tokens',
    name: 'Semantic Design Tokens & Dark Mode',
    category: 'architecture',
    proOnly: true,
    summary: 'Three-layer CSS variable tokens, responsive grids, and cohesive dark/light surfaces.',
    rules: [
      'Route colors, radii, and elevation through semantic CSS custom properties (`--bg`, `--surface`, `--accent`) rather than scattered hex literals.',
      'Verify contrast on both primary surfaces and code/badge containers across dark and light themes.',
      'Test responsive layouts at `375px` mobile, `768px` tablet, and `1280px` desktop widths.'
    ]
  },
  {
    id: 'playwright-e2e',
    name: 'Deterministic Playwright E2E Flows',
    category: 'testing',
    proOnly: true,
    summary: 'Role-based locators, zero arbitrary sleeps, and isolated test state.',
    rules: [
      'Query elements via user-facing locators (`getByRole`, `getByLabel`) instead of brittle CSS class chains.',
      'Never use fixed `waitForTimeout` sleeps; await web-first assertions (`expect(locator).toBeVisible()`).',
      'Isolate storage and network state per test so suites run reliably in parallel.'
    ]
  },
  {
    id: 'python-async-typing',
    name: 'Strict mypy / ruff & Async Concurrency',
    category: 'architecture',
    proOnly: true,
    summary: 'Bounded `asyncio.TaskGroup` concurrency, timeouts, and zero untyped dicts.',
    rules: [
      'Use structured concurrency (`asyncio.TaskGroup`) and explicit timeouts (`asyncio.timeout`) on external calls.',
      'Replace ad-hoc `dict[str, Any]` payloads with `dataclass(slots=True)` or Pydantic models.',
      'Keep `ruff check` and `mypy --strict` at zero warnings across `src/` and `tests/`.'
    ]
  },
  {
    id: 'rust-safety-perf',
    name: 'Idiomatic Rust Error & Memory Discipline',
    category: 'performance',
    proOnly: true,
    summary: 'Zero `.unwrap()` in production paths, `thiserror`, and allocation-conscious slices.',
    rules: [
      'Forbid `.unwrap()` and `.expect()` in non-test code; propagate typed errors via `Result<T, E>` and `?`.',
      'Accept `&str` and `&[T]` in function parameters instead of `String` or `Vec<T>` when ownership is not required.',
      'Ensure `cargo clippy -- -D warnings` and `cargo test` pass cleanly.'
    ]
  },
  {
    id: 'docker-cicd',
    name: 'Hardened Docker & GitHub Actions CI',
    category: 'security',
    proOnly: true,
    summary: 'Multi-stage non-root containers, pinned action permissions, and deterministic lockfiles.',
    rules: [
      'Use multi-stage Docker builds running as a non-root user with `.dockerignore` excluding secrets and `node_modules`.',
      'Set least-privilege `permissions:` blocks in GitHub Actions workflows and install via `npm ci` / locked dependencies.',
      'Never interpolate untrusted PR titles or branch names directly inside `run:` shell scripts.'
    ]
  },
  {
    id: 'rag-llm-evals',
    name: 'Production LLM Tooling, Retries & Guardrails',
    category: 'saas',
    proOnly: true,
    summary: 'Structured schema outputs, token budgets, exponential backoff, and prompt-injection defense.',
    rules: [
      'Enforce JSON Schema / structured outputs on LLM responses and validate parsed payloads before side effects.',
      'Separate untrusted user documents from system instructions and gate destructive tool calls behind explicit confirmation.',
      'Wrap model calls with bounded timeouts, exponential backoff on 429/5xx, and token usage logging.'
    ]
  },
  {
    id: 'react-native-expo',
    name: '60FPS Expo / React Native Architecture',
    category: 'performance',
    proOnly: true,
    summary: 'Virtualized lists, native gesture animations, and offline-first storage resilience.',
    rules: [
      'Render long collections with virtualized `FlatList`/`FlashList` and stable `keyExtractor` functions.',
      'Run animations on the UI thread and respect safe-area insets, keyboard avoidance, and dynamic font scaling.',
      'Handle offline/flaky mobile networks gracefully with optimistic states and retry queues.'
    ]
  },
  {
    id: 'monorepo-boundaries',
    name: 'Monorepo Package Boundary Enforcement',
    category: 'architecture',
    proOnly: true,
    summary: 'Acyclic workspace imports, public `index.ts` barrels, and cacheable task pipelines.',
    rules: [
      'Import sibling workspace packages only through their declared public entrypoints, never deep internal paths.',
      'Keep shared core packages free of app-specific UI or environment globals to prevent circular dependencies.',
      'Ensure build and test tasks declare deterministic inputs/outputs for incremental workspace caching.'
    ]
  },
  {
    id: 'observability-logging',
    name: 'Structured Telemetry & PII Redaction',
    category: 'security',
    proOnly: true,
    summary: 'Correlation request IDs, structured JSON logs, and automatic secret/PII scrubbing.',
    rules: [
      'Emit structured logs with `requestId`, `operation`, `durationMs`, and error codes rather than unstructured strings.',
      'Redact Authorization headers, cookies, tokens, emails, and payment identifiers before logging.',
      'Expose health/readiness checks that verify critical downstream dependencies with bounded timeouts.'
    ]
  },
  {
    id: 'subagent-orchestration',
    name: 'Multi-Agent Decomposition & Review Gate',
    category: 'architecture',
    proOnly: true,
    summary: 'Parallel independent subtasks, explicit file ownership, and fresh-context code review.',
    rules: [
      'Split multi-module work along non-overlapping file boundaries with explicit input/output contracts per task.',
      'Batch independent read, search, and test operations in parallel to minimize turn round-trips.',
      'Run an independent verification pass checking edge cases, security sinks, and full suite green status before merge.'
    ]
  }
];

export function getStackById(id: string): StarterStack {
  return STARTER_STACKS.find((s) => s.id === id) ?? STARTER_STACKS[0];
}

export function getModuleById(id: string): RuleModule | undefined {
  return RULE_MODULES.find((m) => m.id === id);
}
