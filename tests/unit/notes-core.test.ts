/**
 * Unit Tests for notes-core library
 * Tests for validation and pure functions
 */

import { describe, it, expect } from 'vitest';
import { validateNote } from '../../src/lib/notes-core/validation.js';
import { calculateOffset, buildPaginationMetadata } from '../../src/lib/notes-core/pagination.js';
import { normalizeTags } from '../../src/lib/notes-core/validation.js';

describe('validateNote', () => {
  describe('title validation', () => {
    it('should pass for valid title (1-500 chars)', () => {
      const result = validateNote({ title: 'Valid Title', content: 'Content' });
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should fail for missing title', () => {
      const result = validateNote({ title: '', content: 'Content' });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Title is required');
    });

    it('should fail for title > 500 chars', () => {
      const result = validateNote({ title: 'a'.repeat(501), content: 'Content' });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Title must be between 1 and 500 characters');
    });

    it('should fail for whitespace-only title', () => {
      const result = validateNote({ title: '   ', content: 'Content' });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Title is required');
    });
  });

  describe('content validation', () => {
    it('should pass for valid content (1-100k chars)', () => {
      const result = validateNote({ title: 'Title', content: 'Valid content' });
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should fail for missing content', () => {
      const result = validateNote({ title: 'Title', content: '' });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Content is required');
    });

    it('should fail for content > 100k chars', () => {
      const result = validateNote({ title: 'Title', content: 'a'.repeat(100001) });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Content must be between 1 and 100000 characters');
    });

    it('should fail for whitespace-only content', () => {
      const result = validateNote({ title: 'Title', content: '   ' });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Content is required');
    });
  });

  describe('tags validation', () => {
    it('should pass for valid tags (0-20 tags)', () => {
      const result = validateNote({ title: 'Title', content: 'Content', tags: ['tag1', 'tag2'] });
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should pass for null tags', () => {
      const result = validateNote({ title: 'Title', content: 'Content', tags: null });
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should pass for empty tags array', () => {
      const result = validateNote({ title: 'Title', content: 'Content', tags: [] });
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should fail for > 20 tags', () => {
      const tags = Array.from({ length: 21 }, (_, i) => `tag${i}`);
      const result = validateNote({ title: 'Title', content: 'Content', tags });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Maximum 20 tags allowed');
    });

    it('should fail for tag > 50 chars', () => {
      const result = validateNote({ title: 'Title', content: 'Content', tags: ['a'.repeat(51)] });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Each tag must be between 1 and 50 characters');
    });

    it('should fail for empty tag string', () => {
      const result = validateNote({ title: 'Title', content: 'Content', tags: ['valid', ''] });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Each tag must be between 1 and 50 characters');
    });
  });
});

describe('normalizeTags', () => {
  it('should trim whitespace from tags', () => {
    const result = normalizeTags(['  tag1  ', '  tag2  ']);
    expect(result).toEqual(['tag1', 'tag2']);
  });

  it('should convert to lowercase', () => {
    const result = normalizeTags(['TAG1', 'Tag2', 'tAg3']);
    expect(result).toEqual(['tag1', 'tag2', 'tag3']);
  });

  it('should remove duplicates', () => {
    const result = normalizeTags(['tag1', 'tag2', 'tag1', 'TAG2']);
    expect(result).toEqual(['tag1', 'tag2']);
  });

  it('should handle empty array', () => {
    const result = normalizeTags([]);
    expect(result).toEqual([]);
  });

  it('should handle null', () => {
    const result = normalizeTags(null);
    expect(result).toBeNull();
  });
});

describe('pagination utilities', () => {
  describe('calculateOffset', () => {
    it('should calculate correct offset for page 1', () => {
      const offset = calculateOffset(1, 50);
      expect(offset).toBe(0);
    });

    it('should calculate correct offset for page 2', () => {
      const offset = calculateOffset(2, 50);
      expect(offset).toBe(50);
    });

    it('should calculate correct offset for custom page size', () => {
      const offset = calculateOffset(3, 25);
      expect(offset).toBe(50);
    });
  });

  describe('buildPaginationMetadata', () => {
    it('should build correct metadata for page 1', () => {
      const metadata = buildPaginationMetadata(1, 50, 150);
      expect(metadata).toEqual({
        page: 1,
        pageSize: 50,
        totalCount: 150,
        totalPages: 3,
        hasMore: true,
      });
    });

    it('should build correct metadata for last page', () => {
      const metadata = buildPaginationMetadata(3, 50, 150);
      expect(metadata).toEqual({
        page: 3,
        pageSize: 50,
        totalCount: 150,
        totalPages: 3,
        hasMore: false,
      });
    });

    it('should handle empty results', () => {
      const metadata = buildPaginationMetadata(1, 50, 0);
      expect(metadata).toEqual({
        page: 1,
        pageSize: 50,
        totalCount: 0,
        totalPages: 0,
        hasMore: false,
      });
    });
  });
});
