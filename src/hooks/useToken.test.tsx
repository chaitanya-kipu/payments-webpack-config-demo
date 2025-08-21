import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useToken } from './useToken';

describe('useToken', () => {
  const mockGetToken = vi.fn();
  const mockOnError = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch token on mount', async () => {
    mockGetToken.mockResolvedValueOnce('mock-token');

    const { result } = renderHook(() =>
      useToken({
        getToken: mockGetToken,
        onError: mockOnError,
      })
    );

    // Initial state
    expect(result.current.isLoading).toBe(true);
    expect(result.current.token).toBe(null);
    expect(result.current.error).toBe(null);

    // Wait for token fetch
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    // After token fetch
    expect(mockGetToken).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.token).toBe('mock-token');
    expect(result.current.error).toBe(null);
  });

  it('should handle token fetch error', async () => {
    const error = new Error('Token fetch failed');
    mockGetToken.mockRejectedValueOnce(error);

    const { result } = renderHook(() =>
      useToken({
        getToken: mockGetToken,
        onError: mockOnError,
      })
    );

    // Initial state
    expect(result.current.isLoading).toBe(true);
    expect(result.current.token).toBe(null);
    expect(result.current.error).toBe(null);

    // Wait for token fetch
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    // After error
    expect(mockGetToken).toHaveBeenCalledTimes(1);
    expect(mockOnError).toHaveBeenCalledWith('Token fetch failed');
    expect(result.current.isLoading).toBe(false);
    expect(result.current.token).toBe(null);
    expect(result.current.error).toBe('Token fetch failed');
  });

  it('should handle non-Error objects', async () => {
    mockGetToken.mockRejectedValueOnce('Unknown error');

    const { result } = renderHook(() =>
      useToken({
        getToken: mockGetToken,
        onError: mockOnError,
      })
    );

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(mockOnError).toHaveBeenCalledWith('Failed to fetch token');
    expect(result.current.error).toBe('Failed to fetch token');
  });

  it('should not call onError if not provided', async () => {
    const error = new Error('Token fetch failed');
    mockGetToken.mockRejectedValueOnce(error);

    const { result } = renderHook(() =>
      useToken({
        getToken: mockGetToken,
      })
    );

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current.error).toBe('Token fetch failed');
    // No error callback was provided, so it shouldn't throw
  });

  it('should handle multiple token fetches', async () => {
    mockGetToken.mockResolvedValueOnce('first-token').mockResolvedValueOnce('second-token');

    const { result, rerender } = renderHook(({ getToken }) => useToken({ getToken }), {
      initialProps: { getToken: mockGetToken },
    });

    // First fetch
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current.token).toBe('first-token');

    // Rerender with new getToken function
    const newGetToken = vi.fn().mockResolvedValueOnce('second-token');
    rerender({ getToken: newGetToken });

    // Second fetch
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current.token).toBe('second-token');
  });
});
