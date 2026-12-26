import type { AuditReport, ForgeConfig } from './types';

export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const byChars = Math.ceil(trimmed.length / 4);
  const words = trimmed.split(/\s+/).length;
  const byWords = Math.ceil(words * 1.32);
  return Math.round((byChars + byWords) / 2);
}

const CONTRADICTION_PAIRS: [RegExp, RegExp, string][] = [
  [
    /\b(?:minimal|no|avoid|sparse)\s+comments?\b/i,
    /\b(?:comment|document)\s+every\s+(?:single\s+)?line\b/i,
    'Contradictory commenting directives detected ("minimal comments" vs. "comment every line").'
  ],
  [
    /\bzero\s+(?:runtime\s+)?dependenc/i,
    /\balways\s+install\s+libraries\b/i,
    'Conflicting dependency guidance detected ("zero dependencies" vs. "always install libraries").'
  ],
  [
    /\bno\s+tests?\b|\bskip\s+tests?\b/i,
    /\b(?:tdd|failing\s+test\s+first|run\s+.*test)\b/i,
    'Conflicting testing instructions detected ("skip tests" vs. test-first verification).'
  ]
];

export function auditCompiledContent(content: string, config: ForgeConfig): AuditReport {
  const tokens = estimateTokens(content);
  const warnings: string[] = [];
  const tips: string[] = [];
  let score = 100;

  let status: AuditReport['status'] = 'optimal';
  if (tokens > 3000) {
    status = 'heavy';
    score -= 22;
    warnings.push(
      `High context footprint (~${tokens} tokens). Rules over 3,000 tokens dilute agent attention on every turn.`
    );
  } else if (tokens > 1500) {
    status = 'moderate';
    score -= 6;
    tips.push('Consider splitting specialized domain packs into on-demand SKILL.md files.');
  } else {
    tips.push('Lean token footprint keeps instructions crisp across long multi-turn sessions.');
  }

  if (!config.commands.test.trim()) {
    score -= 14;
    warnings.push('Missing `Test` command — agents cannot verify regressions automatically.');
  }

  if (!config.commands.build.trim()) {
    score -= 10;
    warnings.push('Missing `Build` command — compilation errors may slip past verification.');
  }

  for (const [reA, reB, msg] of CONTRADICTION_PAIRS) {
    if (reA.test(content) && reB.test(content)) {
      score -= 16;
      warnings.push(msg);
    }
  }

  if (/\b(?:etc\.|do your best|be careful|write good code)\b/i.test(config.customRules)) {
    score -= 6;
    tips.push('Replace vague phrases ("write good code", "be careful") with concrete checkable rules.');
  }

  return {
    tokens,
    score: Math.max(0, Math.min(100, score)),
    status,
    warnings,
    tips
  };
}
