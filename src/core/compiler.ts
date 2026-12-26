import { RULE_MODULES, getStackById } from './catalog';
import { PRO_CONFIG, canRemoveWatermark, canUseModule } from './pro';
import type { CompiledFile, ForgeConfig, ProState, RuleModule } from './types';

export function toYamlSafeString(raw: string): string {
  const singleLine = String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return JSON.stringify(singleLine);
}

function slugify(raw: string): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'project';
}

function formatCommandsBlock(config: ForgeConfig): string {
  const entries: [string, string][] = [
    ['Install', config.commands.install],
    ['Dev', config.commands.dev],
    ['Test', config.commands.test],
    ['Build', config.commands.build],
    ['Lint / Typecheck', config.commands.lint]
  ].filter(([, cmd]) => cmd.trim().length > 0) as [string, string][];

  if (entries.length === 0) {
    return '- Define explicit `test` and `build` commands before committing changes.';
  }

  return entries.map(([label, cmd]) => `- **${label}:** \`${cmd.trim()}\``).join('\n');
}

function formatModuleSections(activeModules: RuleModule[]): string {
  if (activeModules.length === 0) return '';
  return activeModules
    .map(
      (mod) =>
        `### ${mod.name}\n${mod.rules.map((r) => `- ${r}`).join('\n')}`
    )
    .join('\n\n');
}

function parseCustomRules(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^[-*+]\s+/, ''))
    .filter((line) => line.length > 0);
}

export interface CompileOptions {
  pro?: ProState;
  hideWatermark?: boolean;
}

export function compileAgentFiles(
  config: ForgeConfig,
  options: CompileOptions = {}
): CompiledFile[] {
  const pro: ProState = options.pro ?? { unlocked: false, licenseKey: null };
  const showWatermark = !(canRemoveWatermark(pro) && options.hideWatermark === true);

  const stack = getStackById(config.stackId);
  const enabledSet = new Set(config.enabledModuleIds);
  const activeModules = RULE_MODULES.filter(
    (mod) => enabledSet.has(mod.id) && canUseModule(mod, pro)
  );

  const projectName = config.projectName.trim() || 'Project';
  const summary = config.projectSummary.trim() || stack.summary;
  const commandsBlock = formatCommandsBlock(config);
  const coreRulesBlock = stack.coreRules.map((r) => `- ${r}`).join('\n');
  const moduleBlock = formatModuleSections(activeModules);
  const customList = parseCustomRules(config.customRules);
  const customBlock =
    customList.length > 0
      ? `\n\n## Project-Specific Rules\n${customList.map((r) => `- ${r}`).join('\n')}`
      : '';

  const attribution = showWatermark
    ? `\n\n---\n_Forged with SkillForge — ${PRO_CONFIG.skillForgeRepoUrl}_`
    : '';

  const sharedBody = `## Stack & Context
- **Project:** ${projectName}
- **Profile:** ${stack.name}
- **Summary:** ${summary}

## Verification & CLI Commands
${commandsBlock}

## Core Engineering Guardrails
${coreRulesBlock}${moduleBlock ? `\n\n## Active Guardrail Modules\n\n${moduleBlock}` : ''}${customBlock}`;

  const agentsMd = `# AGENTS.md — ${projectName}\n\n${sharedBody}${attribution}\n`;

  const claudeMd = `# CLAUDE.md — ${projectName}

> Persistent repository memory and execution standards for Claude Code.

${sharedBody}

## Workflow Expectation
1. Read neighboring files and existing tests before proposing edits.
2. Execute \`${config.commands.test.trim() || 'the test suite'}\` and \`${config.commands.build.trim() || 'the build command'}\` and confirm exit code 0 before claiming completion.${attribution}\n`;

  const cursorMdc = `---
description: ${toYamlSafeString(`${projectName} — ${summary}`)}
globs: ${toYamlSafeString(stack.globs)}
alwaysApply: true
---

# ${projectName} Coding Standards

${sharedBody}${attribution}\n`;

  const copilotMd = `# GitHub Copilot Instructions — ${projectName}

Apply these repository conventions across all chat completions, inline edits, and pull request reviews.

${sharedBody}${attribution}\n`;

  const skillSlug = `${slugify(projectName)}-workflow`;
  const skillMd = `---
name: ${toYamlSafeString(skillSlug)}
description: ${toYamlSafeString(`Standard implementation, testing, and verification workflow for ${projectName}. Use whenever modifying features, fixing bugs, or reviewing code in this repository.`)}
---

# ${projectName} Execution Skill

## When to Activate
Invoke this skill before implementing features, refactoring modules, or fixing defects in **${projectName}**.

${sharedBody}

## Completion Checklist
- [ ] All touched modules respect boundary types and single-responsibility scope.
- [ ] Tests ran via \`${config.commands.test.trim() || 'test runner'}\` and passed with zero failures.
- [ ] Production build verified via \`${config.commands.build.trim() || 'build runner'}\`.${attribution}\n`;

  return [
    {
      formatId: 'agents-md',
      label: 'AGENTS.md',
      filename: 'AGENTS.md',
      content: agentsMd
    },
    {
      formatId: 'claude-md',
      label: 'CLAUDE.md',
      filename: 'CLAUDE.md',
      content: claudeMd
    },
    {
      formatId: 'cursor-mdc',
      label: 'Cursor (.mdc)',
      filename: '.cursor/rules/project.mdc',
      content: cursorMdc
    },
    {
      formatId: 'copilot-md',
      label: 'GitHub Copilot',
      filename: '.github/copilot-instructions.md',
      content: copilotMd
    },
    {
      formatId: 'skill-md',
      label: 'SKILL.md',
      filename: 'skills/project-workflow/SKILL.md',
      content: skillMd
    }
  ];
}
