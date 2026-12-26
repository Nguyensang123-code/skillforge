// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { auditCompiledContent, estimateTokens } from '../src/core/auditor';
import type { ForgeConfig } from '../src/core/types';

const baseConfig: ForgeConfig = {
  projectName: 'OrbKit',
  projectSummary: 'Fast web compiler',
  stackId: 'vanilla-web',
  enabledModuleIds: ['concise-diffs', 'verify-before-done'],
  commands: {
    install: 'npm install',
    dev: 'npm run dev',
    test: 'npm test',
    build: 'npm run build',
    lint: 'npm run lint'
  },
  customRules: '- Store pure logic in src/core/.'
};

describe('estimateTokens and auditCompiledContent', () => {
  it('scores a concise, well-commanded rule file as optimal (>= 85)', () => {
    const text = '# OrbKit\n\nRun `npm test` and `npm run build` before completion.\n- Touch only needed lines.';
    expect(estimateTokens(text)).toBeGreaterThan(10);

    const report = auditCompiledContent(text, baseConfig);
    expect(report.status).toBe('optimal');
    expect(report.score).toBeGreaterThanOrEqual(85);
    expect(report.warnings).toHaveLength(0);
  });

  it('flags missing test/build commands, contradictory rules, and heavy (>3000 token) files', () => {
    const bloatedText = 'word '.repeat(3500);
    const brokenConfig: ForgeConfig = {
      ...baseConfig,
      commands: { ...baseConfig.commands, test: '', build: '' },
      customRules: 'Keep minimal comments.\nAlso document every single line with verbose comments.'
    };

    const report = auditCompiledContent(bloatedText, brokenConfig);
    expect(report.status).toBe('heavy');
    expect(report.tokens).toBeGreaterThan(3000);
    expect(report.warnings.length).toBeGreaterThanOrEqual(3);
    expect(report.score).toBeLessThan(75);
  });
});
