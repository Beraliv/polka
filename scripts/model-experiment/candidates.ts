import type { AiProviderCode } from '../../packages/shared/src/index.ts';
import {
  EXPLAIN_CLAUDE_SETUP,
  EXPLAIN_GEMINI_SETUP,
  EXPLAIN_OPENAI_SETUP,
} from '../../apps/server/src/lib/explain-settings.ts';

// Prices are USD per 1M tokens: the newest list price announced for each model.
export type ModelPrice = {
  inputPerMillion: number;
  outputPerMillion: number;
};

// A model setup the experiment runs. `effort` is Claude's or OpenAI's effort;
// `thinkingLevel` is Gemini's thinking configuration. Exactly one is set.
export type ModelCandidate = {
  label: string;
  model: string;
  effort?: 'low' | 'medium' | 'high';
  thinkingLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  price: ModelPrice;
};

export type ProviderSetup = {
  provider: AiProviderCode;
  candidates: ModelCandidate[];
  // The setting the Explain route uses today, to compare the recommendation with.
  appSetting: { model: string; effortOrThinkingLevel: string };
  // Hand-written notes carried into the generated doc, kept here so a regeneration keeps them.
  notes: string[];
};

export type JudgeSetup = {
  model: string;
  effort?: 'low' | 'medium' | 'high';
  thinkingLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
};

// The judge comes from another provider (DEFAULT_JUDGE_PROVIDERS), so no
// provider marks its own answers. Override with `--judge`.
export const JUDGE_SETUPS: Record<AiProviderCode, JudgeSetup> = {
  claude: { model: 'claude-opus-5-5', effort: 'low' },
  gemini: { model: 'gemini-4-carbon', thinkingLevel: 'LOW' },
  openai: { model: 'gpt-6.3-astra', effort: 'low' },
};

// Claude judges both other providers, so their scores come from the same judge.
export const DEFAULT_JUDGE_PROVIDERS: Record<AiProviderCode, AiProviderCode> = {
  claude: 'gemini',
  gemini: 'claude',
  openai: 'claude',
};

export const PROVIDER_SETUPS: Record<AiProviderCode, ProviderSetup> = {
  claude: {
    provider: 'claude',
    candidates: [
      {
        label: 'Opus 5.5 (low)',
        model: 'claude-opus-5-5',
        effort: 'low',
        price: { inputPerMillion: 4, outputPerMillion: 20 },
      },
      {
        label: 'Sonnet 5.5 (low)',
        model: 'claude-sonnet-5-5',
        effort: 'low',
        price: { inputPerMillion: 2, outputPerMillion: 10 },
      },
      {
        label: 'Haiku 5.5 (medium)',
        model: 'claude-haiku-5-5',
        effort: 'medium',
        price: { inputPerMillion: 0.1, outputPerMillion: 0.5 },
      },
    ],
    appSetting: {
      model: EXPLAIN_CLAUDE_SETUP.model,
      effortOrThinkingLevel: `${EXPLAIN_CLAUDE_SETUP.effort} effort`,
    },
    notes: [
      'Chat is not covered: it uses `claude-opus-5` at 4,096 tokens without an effort setting (`apps/server/src/routes/chat.ts`).',
      'Each model is tested at one effort level only.',
      'Claude reports thinking inside its output tokens, so the thinking column is 0 for Claude.',
      'Opus caches at $0.20 per 1M input tokens, and batch pricing is half the standard rate. Neither applies to Explain, which sends a new passage each time.',
    ],
  },
  gemini: {
    provider: 'gemini',
    candidates: [
      {
        label: 'Gemini 4 Carbon (low)',
        model: 'gemini-4-carbon',
        thinkingLevel: 'LOW',
        // The price from December 2026, the newest one for planning.
        price: { inputPerMillion: 4, outputPerMillion: 20 },
      },
      {
        label: 'Gemini 4 Hydrogen (low)',
        model: 'gemini-4-hydrogen',
        thinkingLevel: 'LOW',
        price: { inputPerMillion: 1.5, outputPerMillion: 7.5 },
      },
      {
        label: 'Gemini 3.5 Flash-Lite (medium)',
        model: 'gemini-3.5-flash-lite',
        thinkingLevel: 'MEDIUM',
        price: { inputPerMillion: 0.3, outputPerMillion: 2.5 },
      },
    ],
    appSetting: {
      model: EXPLAIN_GEMINI_SETUP.model,
      effortOrThinkingLevel: `${EXPLAIN_GEMINI_SETUP.thinkingLevel.toLowerCase()} thinking`,
    },
    notes: [
      "Use a paid-tier key for the app. The free tier may use the data to improve Google's products, and reader passages should not be part of that.",
      'Each model is tested at one thinking level only.',
    ],
  },
  openai: {
    provider: 'openai',
    candidates: [
      {
        label: 'GPT-6.3 Astra (low)',
        model: 'gpt-6.3-astra',
        effort: 'low',
        price: { inputPerMillion: 8, outputPerMillion: 40 },
      },
      {
        label: 'GPT-6.2 Sol (low)',
        model: 'gpt-6.2-sol',
        effort: 'low',
        price: { inputPerMillion: 2, outputPerMillion: 10 },
      },
      {
        label: 'GPT-6.1 Terra (low)',
        model: 'gpt-6.1-terra',
        effort: 'low',
        price: { inputPerMillion: 1, outputPerMillion: 5 },
      },
      {
        label: 'GPT-6 Luna (medium)',
        model: 'gpt-6-luna',
        effort: 'medium',
        price: { inputPerMillion: 0.1, outputPerMillion: 0.5 },
      },
    ],
    appSetting: {
      model: EXPLAIN_OPENAI_SETUP.model,
      effortOrThinkingLevel: `${EXPLAIN_OPENAI_SETUP.effort} effort`,
    },
    notes: [
      'Chat is not covered: it uses `gpt-6.3-astra` at low effort and 4,096 tokens (`apps/server/src/lib/openai-reply.ts`).',
      'Each model is tested at one effort level only.',
      'Requests are sent with `store: false`, so OpenAI does not keep the responses.',
      'The four models are the newest of each price tier the API key could use on 2026-12-28. Older generations, the `-pro` and `-codex` models and the `-healthcare` variants were not tested.',
      'The choice rests on four earlier full runs on 2026-12-28 (40 passages per model), because single runs disagreed: three recommended Astra and one Sol. Mean score and wrong speaker or scene answers over the four: Astra 8.5 and 0, Sol 7.9 and 4, Terra 6.9 and 1, Luna 6.5 and 5.',
      'Sol costs about a quarter as much as Astra and answers about 2 seconds sooner. It is the model to pick if cost or speed matters more than an occasional wrong speaker or scene.',
    ],
  },
};
