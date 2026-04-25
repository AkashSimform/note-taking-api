/**
 * Validation Functions
 * Pure functions for validating note data
 */

import type { CreateNoteInput, ValidationResult } from './types.js';

/**
 * Validate note input data
 */
export function validateNote(input: Partial<CreateNoteInput>): ValidationResult {
  const errors: string[] = [];

  // Title validation
  if (!input.title || input.title.trim().length === 0) {
    errors.push('Title is required');
  } else if (input.title.length > 500) {
    errors.push('Title must be between 1 and 500 characters');
  }

  // Content validation
  if (!input.content || input.content.trim().length === 0) {
    errors.push('Content is required');
  } else if (input.content.length > 100000) {
    errors.push('Content must be between 1 and 100000 characters');
  }

  // Tags validation
  if (input.tags !== undefined && input.tags !== null) {
    if (!Array.isArray(input.tags)) {
      errors.push('Tags must be an array');
    } else {
      if (input.tags.length > 20) {
        errors.push('Maximum 20 tags allowed');
      }
      for (const tag of input.tags) {
        if (typeof tag !== 'string' || tag.length === 0 || tag.length > 50) {
          errors.push('Each tag must be between 1 and 50 characters');
          break;
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Normalize tags: trim, lowercase, deduplicate
 */
export function normalizeTags(tags: string[] | null): string[] | null {
  if (!tags || tags.length === 0) {
    return tags;
  }

  const normalized = tags
    .map(tag => tag.trim().toLowerCase())
    .filter((tag, index, self) => self.indexOf(tag) === index);

  return normalized;
}
