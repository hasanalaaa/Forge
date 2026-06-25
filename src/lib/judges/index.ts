/* eslint-disable @typescript-eslint/no-explicit-any */
import { JudgeType } from '@prisma/client';
import { getLanguageModel } from '../llm/factory';
import { generateText } from 'ai';

export interface JudgeInput {
  input: any;
  expected?: string | null;
  actual?: string | null;
  trace?: {
    latencyMs?: number | null;
    estimatedCost?: number | null;
  } | null;
  config?: any;
}

export interface JudgeResult {
  passed: boolean;
  score: number; // 0.0 to 1.0
  reason: string;
  metadata?: any;
}

// ────────────────────────────────────────────────────────
// 1. EXACT MATCH
// ────────────────────────────────────────────────────────
export function evaluateExactMatch(input: JudgeInput): JudgeResult {
  const actual = (input.actual || '').trim();
  const expected = (input.expected || '').trim();
  const config = input.config || {};
  const caseSensitive = config.caseSensitive !== false;

  const match = caseSensitive 
    ? actual === expected 
    : actual.toLowerCase() === expected.toLowerCase();

  return {
    passed: match,
    score: match ? 1 : 0,
    reason: match 
      ? 'Actual response matches expected target exactly.' 
      : `Mismatch. Expected: "${expected}", Actual: "${actual}"`,
  };
}

// ────────────────────────────────────────────────────────
// 2. CONTAINS
// ────────────────────────────────────────────────────────
export function evaluateContains(input: JudgeInput): JudgeResult {
  const actual = input.actual || '';
  const expected = input.expected || '';
  const config = input.config || {};
  const caseSensitive = config.caseSensitive !== false;

  const match = caseSensitive
    ? actual.includes(expected)
    : actual.toLowerCase().includes(expected.toLowerCase());

  return {
    passed: match,
    score: match ? 1 : 0,
    reason: match
      ? `Actual response contains the target text: "${expected}".`
      : `Target text "${expected}" was not found inside the actual response.`,
  };
}

// ────────────────────────────────────────────────────────
// 3. REGEX MATCH
// ────────────────────────────────────────────────────────
export function evaluateRegex(input: JudgeInput): JudgeResult {
  const actual = input.actual || '';
  const config = input.config || {};
  const pattern = config.pattern;

  if (!pattern) {
    return {
      passed: false,
      score: 0,
      reason: 'Configuration error: No regex pattern provided.',
    };
  }

  try {
    const flags = config.flags || '';
    const regex = new RegExp(pattern, flags);
    const match = regex.test(actual);

    return {
      passed: match,
      score: match ? 1 : 0,
      reason: match
        ? `Actual response successfully matched regular expression pattern /${pattern}/.`
        : `Actual response failed to match regular expression pattern /${pattern}/.`,
    };
  } catch (err: any) {
    return {
      passed: false,
      score: 0,
      reason: `Regex compilation error: ${err.message}`,
    };
  }
}

// ────────────────────────────────────────────────────────
// 4. JSON SCHEMA VALIDATION
// ────────────────────────────────────────────────────────
export function evaluateJsonSchema(input: JudgeInput): JudgeResult {
  const actual = (input.actual || '').trim();
  const config = input.config || {};
  const schemaStr = config.schema;

  // 1. Try to parse response as JSON
  let parsedJson: any;
  try {
    parsedJson = JSON.parse(actual);
  } catch (err: any) {
    return {
      passed: false,
      score: 0,
      reason: `Response is not valid JSON. Parse error: ${err.message}`,
    };
  }

  // 2. If no schema is defined, return success since it parsed
  if (!schemaStr) {
    return {
      passed: true,
      score: 1,
      reason: 'Response successfully parsed as valid JSON (no schema constraints specified).',
      metadata: { parsedJson },
    };
  }

  // 3. Basic schema check (JSON Schema format validation)
  try {
    const schemaObj: any = typeof schemaStr === 'string' ? JSON.parse(schemaStr) : schemaStr;
    const requiredKeys = schemaObj.required || [];
    const missingKeys: string[] = [];

    for (const key of requiredKeys) {
      if (!(key in parsedJson)) {
        missingKeys.push(key);
      }
    }

    if (missingKeys.length > 0) {
      return {
        passed: false,
        score: 0.5,
        reason: `JSON parsing succeeded but failed schema validation. Missing required keys: ${missingKeys.join(', ')}`,
        metadata: { parsedJson, missingKeys },
      };
    }

    // Optional properties type check if specified
    const properties = schemaObj.properties || {};
    const typeMismatches: string[] = [];
    for (const [propName, propDef] of Object.entries(properties) as [string, any][]) {
      if (propName in parsedJson && propDef.type) {
        const actualType = typeof parsedJson[propName];
        const expectedType = propDef.type;
        if (expectedType === 'array' && Array.isArray(parsedJson[propName])) continue;
        if (expectedType === 'integer' && Number.isInteger(parsedJson[propName])) continue;
        if (expectedType === 'number' && typeof parsedJson[propName] === 'number') continue;
        if (actualType !== expectedType) {
          typeMismatches.push(`${propName} (expected ${expectedType}, got ${actualType})`);
        }
      }
    }

    if (typeMismatches.length > 0) {
      return {
        passed: false,
        score: 0.5,
        reason: `JSON schema property type mismatch: ${typeMismatches.join(', ')}`,
        metadata: { parsedJson, typeMismatches },
      };
    }

    return {
      passed: true,
      score: 1,
      reason: 'Response successfully parsed and passed all JSON schema validation constraints.',
      metadata: { parsedJson },
    };
  } catch (err: any) {
    return {
      passed: false,
      score: 0.25,
      reason: `JSON Schema evaluation threw an error: ${err.message}`,
    };
  }
}

// ────────────────────────────────────────────────────────
// 5. BLEU SCORE (N-gram Translation evaluation)
// ────────────────────────────────────────────────────────
export function calculateBLEU(candidate: string, reference: string): number {
  const cTokens = candidate.toLowerCase().split(/\s+/).filter(Boolean);
  const rTokens = reference.toLowerCase().split(/\s+/).filter(Boolean);
  
  if (cTokens.length === 0 || rTokens.length === 0) return 0;
  
  // 1-gram precision
  let matches1 = 0;
  const rCount1: Record<string, number> = {};
  for (const token of rTokens) {
    rCount1[token] = (rCount1[token] || 0) + 1;
  }
  for (const token of cTokens) {
    if (rCount1[token] && rCount1[token] > 0) {
      matches1++;
      rCount1[token]--;
    }
  }
  const p1 = matches1 / cTokens.length;

  // Brevity penalty
  const brevityPenalty = cTokens.length < rTokens.length
    ? Math.exp(1 - rTokens.length / cTokens.length)
    : 1;

  // 2-gram precision
  let matches2 = 0;
  let total2 = 0;
  const rCount2: Record<string, number> = {};
  for (let i = 0; i < rTokens.length - 1; i++) {
    const bigram = `${rTokens[i]}_${rTokens[i+1]}`;
    rCount2[bigram] = (rCount2[bigram] || 0) + 1;
  }
  for (let i = 0; i < cTokens.length - 1; i++) {
    const bigram = `${cTokens[i]}_${cTokens[i+1]}`;
    total2++;
    if (rCount2[bigram] && rCount2[bigram] > 0) {
      matches2++;
      rCount2[bigram]--;
    }
  }
  
  const p2 = total2 > 0 ? (matches2 / total2) : 0;
  const score = p2 > 0 ? Math.sqrt(p1 * p2) * brevityPenalty : p1 * brevityPenalty;
  return Number(score.toFixed(4));
}

export function evaluateBleu(input: JudgeInput): JudgeResult {
  const actual = input.actual || '';
  const expected = input.expected || '';
  const config = input.config || {};
  const threshold = config.threshold ?? 0.5;

  const score = calculateBLEU(actual, expected);
  const passed = score >= threshold;

  return {
    passed,
    score,
    reason: passed
      ? `BLEU score is ${score}, meeting the threshold of ${threshold}.`
      : `BLEU score is ${score}, which is below the threshold of ${threshold}.`,
  };
}

// ────────────────────────────────────────────────────────
// 6. ROUGE SCORE (Summarization evaluation)
// ────────────────────────────────────────────────────────
export function calculateROUGE(candidate: string, reference: string): number {
  const cTokens = candidate.toLowerCase().split(/\s+/).filter(Boolean);
  const rTokens = reference.toLowerCase().split(/\s+/).filter(Boolean);

  if (cTokens.length === 0 || rTokens.length === 0) return 0;

  // LCS dynamic programming table
  const m = rTokens.length;
  const n = cTokens.length;
  const dp: number[][] = Array(m + 1).fill(0).map(() => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (rTokens[i - 1] === cTokens[j - 1]) {
        dp[i]![j] = dp[i - 1]![j - 1]! + 1;
      } else {
        dp[i]![j] = Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
      }
    }
  }

  const lcsLength = dp[m]![n]!;
  const recall = lcsLength / m;
  const precision = lcsLength / n;

  if (recall + precision === 0) return 0;
  const f1 = (2 * precision * recall) / (precision + recall);
  return Number(f1.toFixed(4));
}

export function evaluateRouge(input: JudgeInput): JudgeResult {
  const actual = input.actual || '';
  const expected = input.expected || '';
  const config = input.config || {};
  const threshold = config.threshold ?? 0.5;

  const score = calculateROUGE(actual, expected);
  const passed = score >= threshold;

  return {
    passed,
    score,
    reason: passed
      ? `ROUGE-L F1 score is ${score}, meeting the threshold of ${threshold}.`
      : `ROUGE-L F1 score is ${score}, which is below the threshold of ${threshold}.`,
  };
}

// ────────────────────────────────────────────────────────
// 7. SEMANTIC SIMILARITY (Cosine similarity of tokens)
// ────────────────────────────────────────────────────────
export function calculateCosineSimilarity(a: string, b: string): number {
  const cleanA = a.toLowerCase().replace(/[^\w\s]/g, '');
  const cleanB = b.toLowerCase().replace(/[^\w\s]/g, '');
  const wordsA = cleanA.split(/\s+/).filter(Boolean);
  const wordsB = cleanB.split(/\s+/).filter(Boolean);

  if (wordsA.length === 0 || wordsB.length === 0) return 0;

  const freqA: Record<string, number> = {};
  const freqB: Record<string, number> = {};
  const uniqueWords = new Set<string>();

  for (const w of wordsA) {
    freqA[w] = (freqA[w] || 0) + 1;
    uniqueWords.add(w);
  }
  for (const w of wordsB) {
    freqB[w] = (freqB[w] || 0) + 1;
    uniqueWords.add(w);
  }

  let dotProduct = 0;
  let magA = 0;
  let magB = 0;

  for (const w of uniqueWords) {
    const valA = freqA[w] || 0;
    const valB = freqB[w] || 0;
    dotProduct += valA * valB;
    magA += valA * valA;
    magB += valB * valB;
  }

  const magnitude = Math.sqrt(magA) * Math.sqrt(magB);
  if (magnitude === 0) return 0;
  return Number((dotProduct / magnitude).toFixed(4));
}

export function evaluateSemanticSimilarity(input: JudgeInput): JudgeResult {
  const actual = input.actual || '';
  const expected = input.expected || '';
  const config = input.config || {};
  const threshold = config.threshold ?? 0.7;

  const score = calculateCosineSimilarity(actual, expected);
  const passed = score >= threshold;

  return {
    passed,
    score,
    reason: passed
      ? `Semantic similarity is ${score}, meeting the threshold of ${threshold}.`
      : `Semantic similarity is ${score}, which is below the threshold of ${threshold}.`,
  };
}

// ────────────────────────────────────────────────────────
// 8. LATENCY CONSTRAINT
// ────────────────────────────────────────────────────────
export function evaluateLatencyThreshold(input: JudgeInput): JudgeResult {
  const latencyMs = input.trace?.latencyMs;
  const config = input.config || {};
  const maxLatencyMs = config.maxLatencyMs;

  if (latencyMs === undefined || latencyMs === null) {
    return {
      passed: false,
      score: 0,
      reason: 'No latency metrics available for the execution trace.',
    };
  }

  if (!maxLatencyMs) {
    return {
      passed: false,
      score: 0,
      reason: 'Configuration error: No maxLatencyMs threshold configured.',
    };
  }

  const passed = latencyMs <= maxLatencyMs;
  // Score scales linearly down to 0 if latency is twice the threshold
  const score = passed 
    ? 1 
    : Math.max(0, Number((1 - (latencyMs - maxLatencyMs) / maxLatencyMs).toFixed(4)));

  return {
    passed,
    score,
    reason: passed
      ? `Trace latency of ${latencyMs}ms satisfies threshold (<= ${maxLatencyMs}ms).`
      : `Trace latency of ${latencyMs}ms exceeded threshold limit of ${maxLatencyMs}ms.`,
  };
}

// ────────────────────────────────────────────────────────
// 9. COST CONSTRAINT
// ────────────────────────────────────────────────────────
export function evaluateCostThreshold(input: JudgeInput): JudgeResult {
  const estimatedCost = input.trace?.estimatedCost;
  const config = input.config || {};
  const maxCost = config.maxCost;

  if (estimatedCost === undefined || estimatedCost === null) {
    return {
      passed: false,
      score: 0,
      reason: 'No cost metrics available for the execution trace.',
    };
  }

  if (maxCost === undefined || maxCost === null) {
    return {
      passed: false,
      score: 0,
      reason: 'Configuration error: No maxCost threshold configured.',
    };
  }

  const passed = estimatedCost <= maxCost;
  const score = passed ? 1 : 0;

  return {
    passed,
    score,
    reason: passed
      ? `Trace cost of $${estimatedCost.toFixed(6)} satisfies threshold (<= $${maxCost.toFixed(6)}).`
      : `Trace cost of $${estimatedCost.toFixed(6)} exceeded threshold limit of $${maxCost.toFixed(6)}.`,
  };
}

// ────────────────────────────────────────────────────────
// 10. LLM JUDGE
// ────────────────────────────────────────────────────────
export async function evaluateLlmJudge(input: JudgeInput): Promise<JudgeResult> {
  const actual = input.actual || '';
  const expected = input.expected || '';
  const promptInput = typeof input.input === 'string' ? input.input : JSON.stringify(input.input);
  
  const config = input.config || {};
  const rubric = config.rubric || 'Verify that the actual response meets high accuracy and readability standards.';
  const judgeModel = config.model || 'gpt-4o-mini';
  const judgeProvider = config.provider || 'OPENAI';

  try {
    const modelInstance = getLanguageModel(judgeProvider as any, judgeModel);
    
    const evaluationPrompt = `
You are an expert AI judge evaluating a candidate model's response.
Evaluate the candidate response based on the rubric, input instructions, and expected target output.

---
RUBRIC:
${rubric}

---
INPUT INSTRUCTIONS:
${promptInput}

---
EXPECTED TARGET OUTPUT (OPTIONAL REFERENCE):
${expected}

---
ACTUAL CANDIDATE RESPONSE TO EVALUATE:
${actual}

---
Your evaluation output MUST be a strict JSON object matching the following schema. Return ONLY this raw JSON object, without markdown formatting or other explanation:
{
  "passed": boolean,
  "score": number, // floating point number between 0.0 (failure) and 1.0 (perfect)
  "reason": "String explaining the exact evaluation rationale"
}
`;

    const { text } = await generateText({
      model: modelInstance as any,
      prompt: evaluationPrompt,
      temperature: 0.1,
    });

    // Clean markdown wraps if the model returned them despite instructions
    const cleanText = text.replace(/```json/i, '').replace(/```/g, '').trim();
    const evaluation = JSON.parse(cleanText) as { passed: boolean; score: number; reason: string };

    return {
      passed: !!evaluation.passed,
      score: typeof evaluation.score === 'number' ? Math.min(1, Math.max(0, evaluation.score)) : 0,
      reason: evaluation.reason || 'LLM evaluation successfully completed.',
      metadata: { judgeModel, judgeProvider, rawEvaluation: evaluation },
    };
  } catch (err: any) {
    return {
      passed: false,
      score: 0,
      reason: `LLM Judge failed during execution: ${err.message}`,
    };
  }
}

// ────────────────────────────────────────────────────────
// ROUTER FOR ALL JUDGES
// ────────────────────────────────────────────────────────
export async function runJudge(
  type: JudgeType,
  input: JudgeInput
): Promise<JudgeResult> {
  switch (type) {
    case JudgeType.EXACT_MATCH:
      return evaluateExactMatch(input);
    case JudgeType.CONTAINS:
      return evaluateContains(input);
    case JudgeType.REGEX:
      return evaluateRegex(input);
    case JudgeType.JSON_SCHEMA:
      return evaluateJsonSchema(input);
    case JudgeType.BLEU:
      return evaluateBleu(input);
    case JudgeType.ROUGE:
      return evaluateRouge(input);
    case JudgeType.SEMANTIC_SIMILARITY:
      return evaluateSemanticSimilarity(input);
    case JudgeType.LATENCY_THRESHOLD:
      return evaluateLatencyThreshold(input);
    case JudgeType.COST_THRESHOLD:
      return evaluateCostThreshold(input);
    case JudgeType.LLM_JUDGE:
      return await evaluateLlmJudge(input);
    default:
      return {
        passed: false,
        score: 0,
        reason: `Unsupported judge type: ${type}`,
      };
  }
}
