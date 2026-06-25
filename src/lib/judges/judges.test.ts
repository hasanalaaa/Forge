import { describe, it, expect } from 'vitest';
import {
  evaluateExactMatch,
  calculateBLEU,
  evaluateBleu,
  calculateROUGE,
  evaluateRouge,
  calculateCosineSimilarity,
  evaluateSemanticSimilarity,
} from './index';

describe('EXACT_MATCH Judge', () => {
  it('passes on exact match', () => {
    const res = evaluateExactMatch({
      input: '',
      actual: 'hello world',
      expected: 'hello world',
    });
    expect(res.passed).toBe(true);
    expect(res.score).toBe(1);
  });

  it('fails on mismatch', () => {
    const res = evaluateExactMatch({
      input: '',
      actual: 'hello world',
      expected: 'hello there',
    });
    expect(res.passed).toBe(false);
    expect(res.score).toBe(0);
  });

  it('handles case sensitivity settings', () => {
    const resSensitive = evaluateExactMatch({
      input: '',
      actual: 'Hello World',
      expected: 'hello world',
      config: { caseSensitive: true },
    });
    expect(resSensitive.passed).toBe(false);

    const resInsensitive = evaluateExactMatch({
      input: '',
      actual: 'Hello World',
      expected: 'hello world',
      config: { caseSensitive: false },
    });
    expect(resInsensitive.passed).toBe(true);
  });
});

describe('BLEU Score Calculation', () => {
  it('correctly calculates BLEU for identical sentences', () => {
    const score = calculateBLEU('the cat sat on the mat', 'the cat sat on the mat');
    expect(score).toBe(1);
  });

  it('returns a low score for partial mismatch', () => {
    const score = calculateBLEU('the dog sat on the rug', 'the cat sat on the mat');
    expect(score).toBeLessThan(1);
    expect(score).toBeGreaterThan(0);
  });

  it('runs evaluateBleu correctly based on threshold', () => {
    const pass = evaluateBleu({
      input: '',
      actual: 'the cat sat on the mat',
      expected: 'the cat sat on the mat',
      config: { threshold: 0.8 },
    });
    expect(pass.passed).toBe(true);

    const fail = evaluateBleu({
      input: '',
      actual: 'the dog sat on the rug',
      expected: 'the cat sat on the mat',
      config: { threshold: 0.9 },
    });
    expect(fail.passed).toBe(false);
  });
});

describe('ROUGE Score Calculation', () => {
  it('correctly calculates ROUGE-L F1 score', () => {
    const score = calculateROUGE('the cat sat on the mat', 'the cat sat on the mat');
    expect(score).toBe(1);
  });

  it('returns appropriate score for partial summaries', () => {
    const score = calculateROUGE('cat on mat', 'the cat sat on the mat');
    expect(score).toBeLessThan(1);
    expect(score).toBeGreaterThan(0.2);
  });

  it('runs evaluateRouge correctly based on threshold', () => {
    const pass = evaluateRouge({
      input: '',
      actual: 'the cat sat on the mat',
      expected: 'the cat sat on the mat',
      config: { threshold: 0.8 },
    });
    expect(pass.passed).toBe(true);
  });
});

describe('SEMANTIC_SIMILARITY Cosine Similarity Calculation', () => {
  it('correctly computes similarity for identical inputs', () => {
    const score = calculateCosineSimilarity('hello world', 'hello world');
    expect(score).toBe(1);
  });

  it('computes positive similarity for shared words', () => {
    const score = calculateCosineSimilarity('hello world', 'hello there');
    expect(score).toBe(0.5); // Overlapping frequency vector
  });

  it('runs evaluateSemanticSimilarity based on threshold config', () => {
    const res = evaluateSemanticSimilarity({
      input: '',
      actual: 'hello world',
      expected: 'hello there',
      config: { threshold: 0.4 },
    });
    expect(res.passed).toBe(true);

    const res2 = evaluateSemanticSimilarity({
      input: '',
      actual: 'hello world',
      expected: 'hello there',
      config: { threshold: 0.6 },
    });
    expect(res2.passed).toBe(false);
  });
});
