import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { fetchApi } from '../../../utils/ApiUtils';

// Mock the fetchApi utility
vi.mock('../../../utils/ApiUtils', () => ({
  fetchApi: vi.fn(),
  ApiError: class ApiError extends Error {
    status?: number;
    validationErrors?: Array<{ key: string; value: string }>;
    constructor(
      message: string,
      status?: number,
      validationErrors?: Array<{ key: string; value: string }>
    ) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.validationErrors = validationErrors;
    }
  },
}));

// Mock the useToken hook
vi.mock('../../../hooks/useToken', () => ({
  useToken: vi.fn(),
}));

// Mock the UpdateAccountForm component - simplified version
vi.mock('./UpdateAccountForm', () => ({
  default: vi.fn(({ onCancel }) => (
    <div data-testid="update-account-form">
      <button onClick={onCancel}>Cancel</button>
    </div>
  )),
}));

import { useToken } from '../../../hooks/useToken';
import type { IAccountLocationDTO } from '../IAccountLocationDTO';
import UpdateAccount from './UpdateAccount';

const mockFetchApi = vi.mocked(fetchApi);
const mockUseToken = vi.mocked(useToken);

describe('UpdateAccount Component', () => {
  const defaultProps = {
    getToken: vi.fn().mockResolvedValue('test-token'),
    systemSourceInstanceId: 'test-instance-id',
    allLocationsForInstance: [
      { systemSourceLocationId: 'loc-001', name: 'Reception' },
      { systemSourceLocationId: 'loc-002', name: 'Treatment Room 1' },
      { systemSourceLocationId: 'loc-003', name: 'Treatment Room 2' },
    ] as IAccountLocationDTO[],
    onSuccess: vi.fn(),
    onError: vi.fn(),
  };

  const mockTokenResponse = {
    token: 'test-token',
    isLoading: false,
    error: null,
  };

  const mockAccountsResponse = {
    accounts: [
      {
        accountId: 'acc-001',
        stripeAccountId: 'acct_stripe123',
        email: 'test@example.com',
        name: 'Test Account 1',
        locations: [
          { locationId: 'loc-001', name: 'Reception' },
          { locationId: 'loc-002', name: 'Treatment Room 1' },
        ],
      },
      {
        accountId: 'acc-002',
        stripeAccountId: 'acct_stripe456',
        email: 'test2@example.com',
        name: 'Test Account 2',
        locations: [{ locationId: 'loc-003', name: 'Treatment Room 2' }],
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseToken.mockReturnValue(mockTokenResponse);
    mockFetchApi.mockResolvedValue(mockAccountsResponse);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Component Rendering', () => {
    it('renders the component with title', async () => {
      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Accounts')).toBeInTheDocument();
      });
    });

    it('shows loading state when token is loading', () => {
      mockUseToken.mockReturnValue({
        token: null,
        isLoading: true,
        error: null,
      });

      render(<UpdateAccount {...defaultProps} />);

      expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('displays token error when token fails to load', async () => {
      mockUseToken.mockReturnValue({
        token: 'test-token', // Still provide token but with error
        isLoading: false,
        error: 'Failed to get token',
      });

      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText(/Error.*Failed to get token/)).toBeInTheDocument();
      });
    });

    it('displays error when token is missing', async () => {
      mockUseToken.mockReturnValue({
        token: null,
        isLoading: false,
        error: null,
      });

      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText(/Error.*Token not found/)).toBeInTheDocument();
      });
    });

    it('handles API error when fetching accounts', async () => {
      const apiError = new Error('Failed to fetch accounts');
      mockFetchApi.mockRejectedValue(apiError);

      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText(/Error.*Failed to fetch accounts/)).toBeInTheDocument();
      });

      expect(defaultProps.onError).toHaveBeenCalledWith('Failed to fetch accounts');
    });

    it('handles ApiError with custom message', async () => {
      const { ApiError } = await import('../../../utils/ApiUtils');
      const apiError = new ApiError('Custom API error');
      mockFetchApi.mockRejectedValue(apiError);

      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText(/Error.*Custom API error/)).toBeInTheDocument();
      });

      expect(defaultProps.onError).toHaveBeenCalledWith('Custom API error');
    });
  });

  describe('Accounts Display', () => {
    it('displays accounts when loaded successfully', async () => {
      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Test Account 1')).toBeInTheDocument();
        expect(screen.getByText('Test Account 2')).toBeInTheDocument();
      });

      expect(screen.getByText('test@example.com')).toBeInTheDocument();
      expect(screen.getByText('test2@example.com')).toBeInTheDocument();
    });

    it('displays account locations correctly', async () => {
      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Reception')).toBeInTheDocument();
        expect(screen.getByText('Treatment Room 1')).toBeInTheDocument();
        expect(screen.getByText('Treatment Room 2')).toBeInTheDocument();
      });
    });

    it('shows "No locations assigned" when account has no locations', async () => {
      const accountsWithNoLocations = {
        accounts: [
          {
            accountId: 'acc-001',
            stripeAccountId: 'acct_stripe123',
            email: 'test@example.com',
            name: 'Test Account',
            locations: [],
          },
        ],
      };

      mockFetchApi.mockResolvedValue(accountsWithNoLocations);

      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('No locations assigned')).toBeInTheDocument();
      });
    });

    it('shows empty state when no accounts are found', async () => {
      mockFetchApi.mockResolvedValue({ accounts: [] });

      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(
          screen.getByText('No connected accounts found for this instance.')
        ).toBeInTheDocument();
      });
    });

    it('shows edit buttons for each account', async () => {
      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        const editButtons = screen.getAllByText('Edit');
        expect(editButtons).toHaveLength(2);
      });
    });
  });

  describe('Account Editing', () => {
    it('shows edit form when edit button is clicked', async () => {
      const user = userEvent.setup();
      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Test Account 1')).toBeInTheDocument();
      });

      const editButtons = screen.getAllByText('Edit');
      await user.click(editButtons[0]);

      expect(screen.getByTestId('update-account-form')).toBeInTheDocument();
    });

    it('hides edit button when editing an account', async () => {
      const user = userEvent.setup();
      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Test Account 1')).toBeInTheDocument();
      });

      const editButtons = screen.getAllByText('Edit');
      await user.click(editButtons[0]);

      // The edit button for the account being edited should be hidden
      // but other accounts should still show their edit buttons
      await waitFor(() => {
        const remainingEditButtons = screen.getAllByText('Edit');
        expect(remainingEditButtons).toHaveLength(1); // Only one edit button remaining
      });
    });

    it('cancels editing when cancel is clicked', async () => {
      const user = userEvent.setup();
      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Test Account 1')).toBeInTheDocument();
      });

      const editButtons = screen.getAllByText('Edit');
      await user.click(editButtons[0]);

      expect(screen.getByTestId('update-account-form')).toBeInTheDocument();

      const cancelButton = screen.getByText('Cancel');
      await user.click(cancelButton);

      expect(screen.queryByTestId('update-account-form')).not.toBeInTheDocument();
    });
  });

  describe('API Integration', () => {
    it('calls the correct API endpoint on component mount', async () => {
      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(mockFetchApi).toHaveBeenCalledWith(
          `/api/Account/get-accounts-of-instance?instanceId=${encodeURIComponent(defaultProps.systemSourceInstanceId)}`,
          'test-token'
        );
      });
    });

    it('encodes instanceId correctly in API call', async () => {
      const propsWithSpecialInstanceId = {
        ...defaultProps,
        systemSourceInstanceId: 'test-instance with spaces & symbols',
      };

      render(<UpdateAccount {...propsWithSpecialInstanceId} />);

      await waitFor(() => {
        expect(mockFetchApi).toHaveBeenCalledWith(
          `/api/Account/get-accounts-of-instance?instanceId=${encodeURIComponent(propsWithSpecialInstanceId.systemSourceInstanceId)}`,
          'test-token'
        );
      });
    });

    it('handles missing response data gracefully', async () => {
      mockFetchApi.mockResolvedValue({});

      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(
          screen.getByText('No connected accounts found for this instance.')
        ).toBeInTheDocument();
      });
    });

    it('handles null response gracefully', async () => {
      mockFetchApi.mockResolvedValue(null);

      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        expect(
          screen.getByText('No connected accounts found for this instance.')
        ).toBeInTheDocument();
      });
    });
  });

  describe('Callback Integration', () => {
    it('handles error callback when API fails', async () => {
      const apiError = new Error('API connection failed');
      mockFetchApi.mockRejectedValue(apiError);

      render(<UpdateAccount {...defaultProps} />);

      await waitFor(() => {
        // The component transforms generic errors to "Failed to fetch accounts"
        expect(defaultProps.onError).toHaveBeenCalledWith('Failed to fetch accounts');
      });
    });

    it('does not throw when no onError callback is provided', async () => {
      const propsWithoutOnError = {
        ...defaultProps,
        onError: undefined,
      };

      const apiError = new Error('Failed to fetch accounts');
      mockFetchApi.mockRejectedValue(apiError);

      render(<UpdateAccount {...propsWithoutOnError} />);

      await waitFor(() => {
        expect(screen.getByText(/Error.*Failed to fetch accounts/)).toBeInTheDocument();
      });
      // Should not throw error even without onError callback
    });

    it('works properly even when no onSuccess callback is provided', async () => {
      const propsWithoutOnSuccess = {
        ...defaultProps,
        onSuccess: undefined,
      };

      render(<UpdateAccount {...propsWithoutOnSuccess} />);

      await waitFor(() => {
        expect(screen.getByText('Test Account 1')).toBeInTheDocument();
      });

      // Component should render normally even without onSuccess callback
      expect(screen.getByText('Accounts')).toBeInTheDocument();
    });
  });
});
