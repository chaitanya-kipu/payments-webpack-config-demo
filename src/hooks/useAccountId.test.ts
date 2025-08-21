import { renderHook, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { useAccountId } from './useAccountId';

// Hoisted mocks for proper initialization
const { mockFetchApi, MockApiError } = vi.hoisted(() => ({
  mockFetchApi: vi.fn(),
  MockApiError: class ApiError extends Error {
    public status?: number;
    constructor(message: string, status?: number) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
    }
  },
}));

// Mock the fetchApi helper
vi.mock('../utils/ApiUtils', () => ({
  fetchApi: mockFetchApi,
  ApiError: MockApiError,
}));

describe('useAccountId', () => {
  const defaultInstanceId = 'inst_123';
  const defaultLocationId = 'loc_456';
  const defaultToken = 'mock-token';
  const defaultAccountId = 'acct_test_123';

  beforeEach(() => {
    vi.clearAllMocks();
    mockFetchApi.mockReset();
  });

  it('should return loading state initially', () => {
    mockFetchApi.mockResolvedValue({ accountId: defaultAccountId });

    const { result } = renderHook(() =>
      useAccountId(defaultToken, defaultInstanceId, defaultLocationId)
    );

    expect(result.current.accountId).toBeNull();
    expect(result.current.accountIdLoading).toBe(true);
    expect(result.current.accountIdError).toBeNull();
  });

  it('should fetch account ID successfully', async () => {
    mockFetchApi.mockResolvedValue({ accountId: defaultAccountId });

    const { result } = renderHook(() =>
      useAccountId(defaultToken, defaultInstanceId, defaultLocationId)
    );

    await waitFor(() => {
      expect(result.current.accountIdLoading).toBe(false);
    });

    expect(result.current.accountId).toBe(defaultAccountId);
    expect(result.current.accountIdError).toBeNull();
    expect(mockFetchApi).toHaveBeenCalledWith(
      `/api/account/get-account-id?instanceId=${defaultInstanceId}&locationId=${defaultLocationId}&checkChargesEnabled=false`,
      defaultToken
    );
  });

  it('should handle API error', async () => {
    const errorMessage = 'API Error: 404';
    mockFetchApi.mockRejectedValue(new MockApiError(errorMessage));

    const { result } = renderHook(() =>
      useAccountId(defaultToken, defaultInstanceId, defaultLocationId)
    );

    await waitFor(() => {
      expect(result.current.accountIdLoading).toBe(false);
    });

    expect(result.current.accountId).toBeNull();
    expect(result.current.accountIdError).toBe(errorMessage);
  });

  it('should handle null response', async () => {
    mockFetchApi.mockResolvedValue(null);

    const { result } = renderHook(() =>
      useAccountId(defaultToken, defaultInstanceId, defaultLocationId)
    );

    await waitFor(() => {
      expect(result.current.accountIdLoading).toBe(false);
    });

    expect(result.current.accountId).toBeNull();
    expect(result.current.accountIdError).toBe('Account ID not found in response');
  });

  it('should handle empty response', async () => {
    mockFetchApi.mockResolvedValue({});

    const { result } = renderHook(() =>
      useAccountId(defaultToken, defaultInstanceId, defaultLocationId)
    );

    await waitFor(() => {
      expect(result.current.accountIdLoading).toBe(false);
    });

    expect(result.current.accountId).toBeNull();
    expect(result.current.accountIdError).toBe('Account ID not found in response');
  });

  it('should not fetch when token is null', async () => {
    const { result } = renderHook(() => useAccountId(null, defaultInstanceId, defaultLocationId));

    await waitFor(() => {
      expect(result.current.accountIdLoading).toBe(false);
    });

    expect(result.current.accountId).toBeNull();
    expect(result.current.accountIdError).toBeNull();
    expect(mockFetchApi).not.toHaveBeenCalled();
  });

  it('should refetch when token changes', async () => {
    mockFetchApi.mockResolvedValue({ accountId: defaultAccountId });

    const { result, rerender } = renderHook(
      ({ token }: { token: string | null }) =>
        useAccountId(token, defaultInstanceId, defaultLocationId),
      { initialProps: { token: null as string | null } }
    );

    // Initially with null token
    await waitFor(() => {
      expect(result.current.accountIdLoading).toBe(false);
    });
    expect(mockFetchApi).not.toHaveBeenCalled();

    // Update with valid token
    rerender({ token: defaultToken });

    await waitFor(() => {
      expect(result.current.accountIdLoading).toBe(false);
    });

    expect(result.current.accountId).toBe(defaultAccountId);
    expect(mockFetchApi).toHaveBeenCalledWith(
      `/api/account/get-account-id?instanceId=${defaultInstanceId}&locationId=${defaultLocationId}&checkChargesEnabled=false`,
      defaultToken
    );
  });

  it('should handle generic error', async () => {
    const errorMessage = 'Network error';
    mockFetchApi.mockRejectedValue(new Error(errorMessage));

    const { result } = renderHook(() =>
      useAccountId(defaultToken, defaultInstanceId, defaultLocationId)
    );

    await waitFor(() => {
      expect(result.current.accountIdLoading).toBe(false);
    });

    expect(result.current.accountId).toBeNull();
    expect(result.current.accountIdError).toBe(errorMessage);
  });
});
