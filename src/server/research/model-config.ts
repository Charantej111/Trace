// Centralized Server-Side AI Model & Cost Configuration
// Never import this file from browser/client components.

export interface ModelConfig {
  classifyModel: string;
  synthesisModel: string;
  embeddingModel: string;
  inputCostPerMillionUsd: number;
  outputCostPerMillionUsd: number;
}

export function getModelConfig(): ModelConfig {
  return {
    classifyModel: process.env.GEMINI_CLASSIFY_MODEL || process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite',
    synthesisModel: process.env.GEMINI_SYNTHESIS_MODEL || process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    embeddingModel: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
    inputCostPerMillionUsd: 0.1,
    outputCostPerMillionUsd: 0.4,
  };
}

export function estimateTokenCount(text: string): number {
  return Math.ceil((text || '').length / 4);
}

export function estimateGeminiCostUsd(inputTokens: number, outputTokens: number): number {
  const cfg = getModelConfig();
  const cost =
    (inputTokens / 1_000_000) * cfg.inputCostPerMillionUsd +
    (outputTokens / 1_000_000) * cfg.outputCostPerMillionUsd;
  return Number(cost.toFixed(6));
}

export const PROMPT_VERSIONS = {
  entityResolution: 'entity-v1',
  researchPlanner: 'planner-v1',
  recordClassification: 'classify-v1',
  synthesis: 'synthesis-v1',
} as const;
