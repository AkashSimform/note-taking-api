/**
 * AI Summary Service
 * Generate summaries using OpenAI API with retry logic
 */

import OpenAI from 'openai';
import type { ValidationResult, SummaryResult } from '../types.js';
import { getAIConfig, validateAIConfig } from './config.js';
import { ValidationError, AIServiceError, TimeoutError } from '../errors.js';

/**
 * Validate summary request
 */
export function validateSummaryRequest(content: string): ValidationResult {
  const errors: string[] = [];

  if (!content || content.trim().length < 50) {
    errors.push('Content must be at least 50 characters for summarization');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Retry function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: {
    maxRetries?: number;
    baseDelay?: number;
    timeout?: number;
  } = {}
): Promise<T> {
  const maxRetries = options.maxRetries || 3;
  const baseDelay = options.baseDelay || 1000;
  const timeout = options.timeout || 30000;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      // Wrap in timeout promise
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new TimeoutError('Operation', timeout)), timeout);
      });

      const result = await Promise.race([fn(), timeoutPromise]);
      return result;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Don't retry on timeout
      if (lastError instanceof TimeoutError) {
        throw lastError;
      }

      // If not last attempt, wait with exponential backoff
      if (attempt < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('Retry failed');
}

/**
 * Generate summary using OpenAI
 */
export async function generateSummary(
  content: string,
  options: {
    apiKey?: string;
    model?: string;
    temperature?: number;
    maxTokens?: number;
  } = {}
): Promise<SummaryResult> {
  // Validate request
  const validation = validateSummaryRequest(content);
  if (!validation.valid) {
    throw new ValidationError('Invalid summary request', validation.errors);
  }

  // Get configuration
  const config = getAIConfig();
  const apiKey = options.apiKey || config.apiKey;
  const model = options.model || config.model;
  const temperature = options.temperature ?? config.temperature;
  const maxTokens = options.maxTokens ?? config.maxTokens;

  // Validate config
  const configValidation = validateAIConfig({ ...config, apiKey });
  if (!configValidation.valid) {
    throw new ValidationError('Invalid AI configuration', configValidation.errors);
  }

  // Initialize OpenAI client
  const openai = new OpenAI({ apiKey });

  const startTime = Date.now();
  let attempts = 0;

  try {
    const result = await retryWithBackoff(
      async () => {
        attempts++;
        
        const completion = await openai.chat.completions.create({
          model,
          messages: [
            {
              role: 'system',
              content: 'You are a helpful assistant that creates concise 2-3 sentence summaries of text content.',
            },
            {
              role: 'user',
              content: `Please summarize the following text in 2-3 sentences:\n\n${content}`,
            },
          ],
          temperature,
          max_tokens: maxTokens,
        });

        const summary = completion.choices[0]?.message?.content?.trim();
        if (!summary) {
          throw new Error('No summary generated');
        }

        return summary;
      },
      {
        maxRetries: config.maxRetries,
        timeout: config.timeout,
      }
    );

    const duration = Date.now() - startTime;

    // Log AI request details
    console.log(`[AI Summary] Model: ${model}, Attempts: ${attempts}, Duration: ${duration}ms`);

    return {
      summary: result,
      modelVersion: model,
      generatedAt: new Date().toISOString(),
      attempts,
      duration,
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`[AI Summary Error] Model: ${model}, Attempts: ${attempts}, Duration: ${duration}ms`, error);

    if (error instanceof TimeoutError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new AIServiceError(message, error instanceof Error ? error : null);
  }
}
