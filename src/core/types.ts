export type AgentFormatId =
  | 'agents-md'
  | 'claude-md'
  | 'cursor-mdc'
  | 'copilot-md'
  | 'skill-md';

export interface ProjectCommands {
  install: string;
  dev: string;
  test: string;
  build: string;
  lint: string;
}

export interface StarterStack {
  id: string;
  name: string;
  badge: string;
  proOnly: boolean;
  summary: string;
  globs: string;
  defaultCommands: ProjectCommands;
  coreRules: string[];
  defaultModules: string[];
}

export type RuleCategory =
  | 'core'
  | 'security'
  | 'testing'
  | 'architecture'
  | 'saas'
  | 'performance';

export interface RuleModule {
  id: string;
  name: string;
  category: RuleCategory;
  proOnly: boolean;
  summary: string;
  rules: string[];
}

export interface ProState {
  unlocked: boolean;
  licenseKey: string | null;
}

export type ManifestScanResult =
  | {
      ok: true;
      projectName: string;
      stackId: string;
      detectedTech: string[];
      commands: ProjectCommands;
      recommendedModules: string[];
    }
  | {
      ok: false;
      error: string;
    };

export interface ForgeConfig {
  projectName: string;
  projectSummary: string;
  stackId: string;
  enabledModuleIds: string[];
  commands: ProjectCommands;
  customRules: string;
}

export interface CompiledFile {
  formatId: AgentFormatId;
  label: string;
  filename: string;
  content: string;
}

export interface AuditReport {
  tokens: number;
  score: number;
  status: 'optimal' | 'moderate' | 'heavy';
  warnings: string[];
  tips: string[];
}
