// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { compileAgentFiles, toYamlSafeString } from '../src/core/compiler';
import type { ForgeConfig } from '../src/core/types';

const sampleConfig: ForgeConfig = {
  projectName: 'Acme SaaS',
  projectSummary: 'Multi-tenant billing: "fast" & safe\nwith Next.js',
  stackId: 'ts-react-vite',
  enabledModuleIds: ['concise-diffs', 'verify-before-done', 'owasp-security', 'strict-tdd'],
  commands: {
    install: 'npm install',
    dev: 'npm run dev',
    test: 'npm test',
    build: 'npm run build',
    lint: 'npm run lint'
  },
  customRules: '- Keep API handlers inside src/api/.\n- Never mutate request globals.'
};

describe('toYamlSafeString', () => {
  it('normalizes newlines and escapes double quotes for safe YAML frontmatter', () => {
    const safe = toYamlSafeString('Hello: "world"\nnext line');
    expect(safe).toBe('"Hello: \\"world\\" next line"');
    expect(safe).not.toContain('\n');
  });
});

describe('compileAgentFiles', () => {
  it('compiles all 5 target agent files with valid YAML frontmatter on Cursor and SKILL.md', () => {
    const files = compileAgentFiles(sampleConfig);
    expect(files.map((f) => f.filename)).toEqual([
      'AGENTS.md',
      'CLAUDE.md',
      '.cursor/rules/project.mdc',
      '.github/copilot-instructions.md',
      'skills/project-workflow/SKILL.md'
    ]);

    const cursorFile = files.find((f) => f.formatId === 'cursor-mdc')!;
    expect(cursorFile.content.startsWith('---\n')).toBe(true);
    expect(cursorFile.content).toContain('alwaysApply: true');

    const skillFile = files.find((f) => f.formatId === 'skill-md')!;
    expect(skillFile.content.startsWith('---\nname: ')).toBe(true);
  });

  it('filters out locked Pro modules and keeps attribution for Free users, while unlocking both for Pro', () => {
    const freeFiles = compileAgentFiles(sampleConfig, {
      pro: { unlocked: false, licenseKey: null },
      hideWatermark: true
    });
    const freeAgents = freeFiles[0].content;
    expect(freeAgents).toContain('Touch only the files and lines required');
    // owasp-security is proOnly -> must be excluded for Free
    expect(freeAgents).not.toContain('Use parameterized queries exclusively');
    expect(freeAgents).toContain('Forged with SkillForge');

    const proFiles = compileAgentFiles(sampleConfig, {
      pro: { unlocked: true, licenseKey: 'SF-PRO-2026-VIP1-7788' },
      hideWatermark: true
    });
    const proAgents = proFiles[0].content;
    expect(proAgents).toContain('Use parameterized queries exclusively');
    expect(proAgents).not.toContain('Forged with SkillForge');
  });
});
