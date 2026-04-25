/**
 * AI Summary Service Configuration
 * Configuration for OpenAI integration
 */

export interface AIConfig {
  apiKey: string;
  model: string;
  timeout: number;
  maxRetries: number;
  temperature: number;
  maxTokens: number;
}

/**
 * Get AI configuration from environment variables
 */
export function getAIConfig(): AIConfig {
  return {
    apiKey: process.env['OPENAI_API_KEY'] || '',
    model: process.env['OPENAI_MODEL'] || 'gpt-4o-mini',
    timeout: parseInt(process.env['OPENAI_TIMEOUT_MS'] || '30000', 10),
    maxRetries: parseInt(process.env['OPENAI_MAX_RETRIES'] || '3', 10),
    temperature: parseFloat(process.env['AI_TEMPERATURE'] || '0.3'),
    maxTokens: parseInt(process.env['AI_SUMMARY_MAX_TOKENS'] || '150', 10),
  };
}

/**
 * Validate AI configuration
 */
export function validateAIConfig(config: AIConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!config.apiKey) {
    errors.push('OPENAI_API_KEY is required');
  }

  if (config.timeout <= 0) {
    errors.push('Timeout must be positive');
  }

  if (config.maxRetries < 0) {
    errors.push('Max retries must be non-negative');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
