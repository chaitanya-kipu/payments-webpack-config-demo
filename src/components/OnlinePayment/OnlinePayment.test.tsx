import { describe, it, vi, beforeEach, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import OnlinePayment from './OnlinePayment';

// Mock Stripe
vi.mock('@stripe/stripe-js', () => ({
  loadStripe: vi.fn().mockResolvedValue({
    elements: vi.fn(),
  }),
}));

vi.mock('@stripe/react-stripe-js', () => ({
  Elements: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="stripe-elements">{children}</div>
  ),
}));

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

vi.mock('./CheckoutForm', () => ({
  default: ({ accountId }: { accountId: string }) => (
    <div data-testid="checkout-form">CheckoutForm with accountId: {accountId}</div>
  ),
}));

// Mock the fetchApi helper
vi.mock('../../utils/ApiUtils', () => ({
  fetchApi: mockFetchApi,
  ApiError: MockApiError,
}));

// Mock environment variables
vi.mock('import.meta.env', () => ({
  VITE_REACT_APP_API_URL: 'https://localhost:7218',
  VITE_REACT_APP_STRIPE_PUBLIC_KEY: 'pk_test_mock',
}));

describe('OnlinePayment', () => {
  const mockProps = {
    getToken: vi.fn().mockResolvedValue('mock-token'),
    instanceId: 'test-instance',
    locationId: 'test-location',
    amount: 100,
    currency: 'usd',
    returnUrl: 'https://example.com/return',
    patient: {
      systemSourcePatientId: '550e8400-e29b-41d4-a716-446655440123',
      firstName: 'John',
      midleName: null,
      lastName: 'Doe',
      dateOfBirth: '1990-01-01',
      ssn: null,
      email: 'john.doe@example.com',
      phone: '+1234567890',
      gender: 'Male',
    },
    systemSourceUser: {
      id: 'USR-123',
      name: 'Test User',
    },
    onSuccess: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockFetchApi.mockReset();
  });

  it('renders loading state initially', () => {
    render(<OnlinePayment {...mockProps} />);
    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
  });

  it('fetches accountId and renders checkout form on success', async () => {
    // Mock successful API responses
    mockFetchApi.mockResolvedValueOnce({
      accountId: 'acct_test_123',
    });

    render(<OnlinePayment {...mockProps} />);

    // Wait for the component to load
    await waitFor(() => {
      expect(screen.getByTestId('stripe-elements')).toBeInTheDocument();
    });

    // Verify the API was called correctly
    expect(mockFetchApi).toHaveBeenCalledWith(
      '/api/account/get-account-id?instanceId=test-instance&locationId=test-location&checkChargesEnabled=true',
      'mock-token'
    );

    // Verify checkout form is rendered with correct accountId
    expect(screen.getByTestId('checkout-form')).toBeInTheDocument();
    expect(screen.getByText('CheckoutForm with accountId: acct_test_123')).toBeInTheDocument();
  });

  it('shows error when API fails', async () => {
    // Mock failed API response
    mockFetchApi.mockRejectedValueOnce(new MockApiError('API Error: 404'));

    render(<OnlinePayment {...mockProps} />);

    await waitFor(() => {
      expect(screen.getByText('Error: API Error: 404')).toBeInTheDocument();
    });
  });

  it('shows error when account not found', async () => {
    // Mock API response with no account
    mockFetchApi.mockResolvedValueOnce(null);

    render(<OnlinePayment {...mockProps} />);

    await waitFor(() => {
      expect(screen.getByText('Error: Account ID not found in response')).toBeInTheDocument();
    });
  });

  it('shows error when token is not available', async () => {
    const propsWithoutToken = {
      ...mockProps,
      getToken: vi.fn().mockResolvedValue(null),
    };

    render(<OnlinePayment {...propsWithoutToken} />);

    // Wait for the token loading to complete and then check for error
    await waitFor(
      () => {
        expect(screen.getByText('Error: Token not found')).toBeInTheDocument();
      },
      { timeout: 2000 }
    );
  });

  it('waits for token before making API call', async () => {
    // Mock delayed token response
    const delayedGetToken = vi
      .fn()
      .mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve('delayed-token'), 100))
      );

    mockFetchApi.mockResolvedValueOnce({
      accountId: 'acct_delayed',
    });

    render(<OnlinePayment {...mockProps} getToken={delayedGetToken} />);

    // Should show loading initially
    expect(screen.getByLabelText('Loading')).toBeInTheDocument();

    // Wait for token and API call
    await waitFor(() => {
      expect(mockFetchApi).toHaveBeenCalledWith(
        expect.stringContaining('/api/account/get-account-id'),
        'delayed-token'
      );
    });
  });

  describe('Validation Tests', () => {
    beforeEach(() => {
      // Mock successful token and account ID for validation tests
      mockFetchApi.mockResolvedValueOnce({
        accountId: 'acct_test_123',
      });
    });

    it('shows validation error when patient is null', async () => {
      const propsWithNullPatient = {
        ...mockProps,
        patient: null as unknown as typeof mockProps.patient,
      };

      render(<OnlinePayment {...propsWithNullPatient} />);

      await waitFor(() => {
        expect(screen.getByText('Validation Errors')).toBeInTheDocument();
        expect(screen.getByText('Patient information is required')).toBeInTheDocument();
      });

      // Should not render the checkout form
      expect(screen.queryByTestId('checkout-form')).not.toBeInTheDocument();
    });

    it('shows validation error when patient ID is empty', async () => {
      const propsWithEmptyPatientId = {
        ...mockProps,
        patient: {
          ...mockProps.patient,
          systemSourcePatientId: '',
        },
      };

      render(<OnlinePayment {...propsWithEmptyPatientId} />);

      await waitFor(() => {
        expect(screen.getByText('Validation Errors')).toBeInTheDocument();
        expect(screen.getByText('Patient ID is required')).toBeInTheDocument();
      });

      expect(screen.queryByTestId('checkout-form')).not.toBeInTheDocument();
    });

    it('shows validation error when patient first name is empty', async () => {
      const propsWithEmptyFirstName = {
        ...mockProps,
        patient: {
          ...mockProps.patient,
          firstName: '',
        },
      };

      render(<OnlinePayment {...propsWithEmptyFirstName} />);

      await waitFor(() => {
        expect(screen.getByText('Validation Errors')).toBeInTheDocument();
        expect(screen.getByText('Patient first name is required')).toBeInTheDocument();
      });

      expect(screen.queryByTestId('checkout-form')).not.toBeInTheDocument();
    });

    it('shows validation error when patient last name is empty', async () => {
      const propsWithEmptyLastName = {
        ...mockProps,
        patient: {
          ...mockProps.patient,
          lastName: '',
        },
      };

      render(<OnlinePayment {...propsWithEmptyLastName} />);

      await waitFor(() => {
        expect(screen.getByText('Validation Errors')).toBeInTheDocument();
        expect(screen.getByText('Patient last name is required')).toBeInTheDocument();
      });

      expect(screen.queryByTestId('checkout-form')).not.toBeInTheDocument();
    });

    it('shows validation error when system source user is null', async () => {
      const propsWithNullSystemUser = {
        ...mockProps,
        systemSourceUser: null as unknown as typeof mockProps.systemSourceUser,
      };

      render(<OnlinePayment {...propsWithNullSystemUser} />);

      await waitFor(() => {
        expect(screen.getByText('Validation Errors')).toBeInTheDocument();
        expect(screen.getByText('System source user information is required')).toBeInTheDocument();
      });

      expect(screen.queryByTestId('checkout-form')).not.toBeInTheDocument();
    });

    it('shows validation error when system source user ID is empty', async () => {
      const propsWithEmptySystemUserId = {
        ...mockProps,
        systemSourceUser: {
          ...mockProps.systemSourceUser,
          id: '',
        },
      };

      render(<OnlinePayment {...propsWithEmptySystemUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Validation Errors')).toBeInTheDocument();
        expect(screen.getByText('System source user ID is required')).toBeInTheDocument();
      });

      expect(screen.queryByTestId('checkout-form')).not.toBeInTheDocument();
    });

    it('shows validation error when system source user name is empty', async () => {
      const propsWithEmptySystemUserName = {
        ...mockProps,
        systemSourceUser: {
          ...mockProps.systemSourceUser,
          name: '',
        },
      };

      render(<OnlinePayment {...propsWithEmptySystemUserName} />);

      await waitFor(() => {
        expect(screen.getByText('Validation Errors')).toBeInTheDocument();
        expect(screen.getByText('System source user name is required')).toBeInTheDocument();
      });

      expect(screen.queryByTestId('checkout-form')).not.toBeInTheDocument();
    });

    it('shows multiple validation errors when multiple fields are invalid', async () => {
      const propsWithMultipleErrors = {
        ...mockProps,
        patient: {
          ...mockProps.patient,
          systemSourcePatientId: '',
          firstName: '',
          lastName: '',
        },
        systemSourceUser: {
          id: '',
          name: '',
        },
      };

      render(<OnlinePayment {...propsWithMultipleErrors} />);

      await waitFor(() => {
        expect(screen.getByText('Validation Errors')).toBeInTheDocument();
        expect(screen.getByText('Patient ID is required')).toBeInTheDocument();
        expect(screen.getByText('Patient first name is required')).toBeInTheDocument();
        expect(screen.getByText('Patient last name is required')).toBeInTheDocument();
        expect(screen.getByText('System source user ID is required')).toBeInTheDocument();
        expect(screen.getByText('System source user name is required')).toBeInTheDocument();
      });

      expect(screen.queryByTestId('checkout-form')).not.toBeInTheDocument();
    });

    it('does not show validation errors when all required fields are valid', async () => {
      render(<OnlinePayment {...mockProps} />);

      // Wait for loading to complete and check that no validation errors are shown
      await waitFor(() => {
        expect(screen.queryByText('Validation Errors')).not.toBeInTheDocument();
        expect(screen.queryByText('Patient information is required')).not.toBeInTheDocument();
        expect(screen.queryByText('Patient ID is required')).not.toBeInTheDocument();
        expect(
          screen.queryByText('System source user information is required')
        ).not.toBeInTheDocument();
      });

      // Should render the checkout form instead
      await waitFor(() => {
        expect(screen.getByTestId('checkout-form')).toBeInTheDocument();
      });
    });
  });
});
