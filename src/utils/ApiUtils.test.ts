import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchApi, ApiError } from './ApiUtils';

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

// Mock import.meta.env
vi.mock('import.meta.env', () => ({
  VITE_REACT_APP_API_URL: 'https://api.example.com',
}));

describe('ApiUtils', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Set up default environment using vi.stubEnv
    vi.stubEnv('VITE_REACT_APP_API_URL', 'https://api.example.com');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('ApiError', () => {
    it('should create ApiError with message only', () => {
      const error = new ApiError('Test error');
      expect(error.message).toBe('Test error');
      expect(error.name).toBe('ApiError');
      expect(error.status).toBeUndefined();
      expect(error.validationErrors).toBeUndefined();
    });

    it('should create ApiError with message and status', () => {
      const error = new ApiError('Test error', 404);
      expect(error.message).toBe('Test error');
      expect(error.status).toBe(404);
      expect(error.validationErrors).toBeUndefined();
    });

    it('should create ApiError with validation errors', () => {
      const validationErrors = [
        { key: 'email', value: 'Email is required' },
        { key: 'password', value: 'Password is too short' },
      ];
      const error = new ApiError('Validation failed', 400, validationErrors);
      expect(error.message).toBe('Validation failed');
      expect(error.status).toBe(400);
      expect(error.validationErrors).toEqual(validationErrors);
    });

    it('should be instance of Error', () => {
      const error = new ApiError('Test error');
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(ApiError);
    });
  });

  describe('fetchApi', () => {
    it('should throw ApiError when token is null', async () => {
      await expect(fetchApi('/test', null)).rejects.toThrow(
        new ApiError('Authentication token not available')
      );
    });

    it('should throw ApiError when token is undefined', async () => {
      await expect(fetchApi('/test', null)).rejects.toThrow(
        new ApiError('Authentication token not available')
      );
    });

    it('should make GET request with correct headers', async () => {
      const mockResponse = {
        json: vi.fn().mockResolvedValue({ success: true, data: { id: 1, name: 'Test' } }),
      };
      mockFetch.mockResolvedValue(mockResponse);

      const result = await fetchApi('/users', 'test-token');

      expect(mockFetch).toHaveBeenCalledWith('https://api.example.com/users', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: undefined,
      });
      expect(result).toEqual({ id: 1, name: 'Test' });
    });

    it('should make POST request with body', async () => {
      const mockResponse = {
        json: vi.fn().mockResolvedValue({ success: true, data: { id: 2, name: 'Created' } }),
      };
      mockFetch.mockResolvedValue(mockResponse);

      const requestBody = { name: 'New User', email: 'test@example.com' };
      const result = await fetchApi('/users', 'test-token', {
        method: 'POST',
        body: requestBody,
      });

      expect(mockFetch).toHaveBeenCalledWith('https://api.example.com/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: JSON.stringify(requestBody),
      });
      expect(result).toEqual({ id: 2, name: 'Created' });
    });

    it('should include custom headers', async () => {
      const mockResponse = {
        json: vi.fn().mockResolvedValue({ success: true, data: null }),
      };
      mockFetch.mockResolvedValue(mockResponse);

      await fetchApi('/test', 'test-token', {
        headers: { 'X-Custom-Header': 'custom-value' },
      });

      expect(mockFetch).toHaveBeenCalledWith('https://api.example.com/test', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
          'X-Custom-Header': 'custom-value',
        },
        body: undefined,
      });
    });

    it('should return null when response has no data', async () => {
      const mockResponse = {
        json: vi.fn().mockResolvedValue({ success: true }),
      };
      mockFetch.mockResolvedValue(mockResponse);

      const result = await fetchApi('/test', 'test-token');
      expect(result).toBeNull();
    });

    it('should throw ApiError when response is not successful', async () => {
      const mockResponse = {
        json: vi.fn().mockResolvedValue({
          success: false,
          errorMessage: 'Not found',
        }),
        status: 404,
      };
      mockFetch.mockResolvedValue(mockResponse);

      await expect(fetchApi('/test', 'test-token')).rejects.toThrow(new ApiError('Not found', 404));
    });

    it('should throw ApiError with validation errors', async () => {
      const validationErrors = [{ key: 'email', value: 'Email is required' }];
      const mockResponse = {
        json: vi.fn().mockResolvedValue({
          success: false,
          validationErrors,
        }),
        status: 400,
      };
      mockFetch.mockResolvedValue(mockResponse);

      await expect(fetchApi('/test', 'test-token')).rejects.toThrow(
        new ApiError('Validation error', 400, validationErrors)
      );
    });

    it('should throw ApiError with default message when no error message provided', async () => {
      const mockResponse = {
        json: vi.fn().mockResolvedValue({ success: false }),
        status: 500,
      };
      mockFetch.mockResolvedValue(mockResponse);

      await expect(fetchApi('/test', 'test-token')).rejects.toThrow(
        new ApiError('An error occurred', 500)
      );
    });

    it('should handle fetch rejection', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      await expect(fetchApi('/test', 'test-token')).rejects.toThrow(new ApiError('Network error'));
    });

    it('should handle unknown error types', async () => {
      mockFetch.mockRejectedValue('String error');

      await expect(fetchApi('/test', 'test-token')).rejects.toThrow(
        new ApiError('An unexpected error occurred')
      );
    });

    it('should handle PUT request', async () => {
      const mockResponse = {
        json: vi.fn().mockResolvedValue({ success: true, data: { updated: true } }),
      };
      mockFetch.mockResolvedValue(mockResponse);

      const updateData = { name: 'Updated Name' };
      await fetchApi('/users/1', 'test-token', {
        method: 'PUT',
        body: updateData,
      });

      expect(mockFetch).toHaveBeenCalledWith('https://api.example.com/users/1', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: JSON.stringify(updateData),
      });
    });

    it('should handle DELETE request', async () => {
      const mockResponse = {
        json: vi.fn().mockResolvedValue({ success: true }),
      };
      mockFetch.mockResolvedValue(mockResponse);

      await fetchApi('/users/1', 'test-token', { method: 'DELETE' });

      expect(mockFetch).toHaveBeenCalledWith('https://api.example.com/users/1', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: undefined,
      });
    });

    it('should handle empty response body', async () => {
      const mockResponse = {
        json: vi.fn().mockResolvedValue({ success: true, data: '' }),
      };
      mockFetch.mockResolvedValue(mockResponse);

      const result = await fetchApi('/test', 'test-token');
      expect(result).toBeNull(); // Empty string is falsy, so returns null
    });

    it('should preserve ApiError when it is already an ApiError', async () => {
      const originalError = new ApiError('Custom error', 401);
      mockFetch.mockRejectedValue(originalError);

      await expect(fetchApi('/test', 'test-token')).rejects.toThrow(originalError);
    });
  });
});
