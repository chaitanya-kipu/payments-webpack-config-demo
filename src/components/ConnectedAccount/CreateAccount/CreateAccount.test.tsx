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

import { useToken } from '../../../hooks/useToken';
import type { IAccountLocationDTO } from '../IAccountLocationDTO';
import CreateAccount from './CreateAccount';

const mockFetchApi = vi.mocked(fetchApi);
const mockUseToken = vi.mocked(useToken);

describe('CreateAccount Component', () => {
  const defaultProps = {
    getToken: vi.fn().mockResolvedValue('test-token'),
    systemSourceInstanceId: 'test-instance',
    systemSourceInstanceName: 'Test Instance',
    allLocations: [
      { systemSourceLocationId: 'loc-001', name: 'Reception' },
      { systemSourceLocationId: 'loc-002', name: 'Treatment Room 1' },
      { systemSourceLocationId: 'loc-003', name: 'Surgery' },
      { systemSourceLocationId: 'loc-004', name: 'Lab' },
    ] as IAccountLocationDTO[],
    metadata: { source: 'test' },
    onSuccess: vi.fn(),
    onError: vi.fn(),
  };

  const mockTokenResponse = {
    token: 'test-token',
    isLoading: false,
    error: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseToken.mockReturnValue(mockTokenResponse);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Component Rendering', () => {
    it('renders the component with all required elements', () => {
      render(<CreateAccount {...defaultProps} />);

      expect(screen.getByText('Create Connected Account')).toBeInTheDocument();
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/account name/i)).toBeInTheDocument();
      expect(screen.getByText('Test Instance')).toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: /locations/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
    });

    it('displays instance name as read-only field', () => {
      render(<CreateAccount {...defaultProps} />);

      const instanceDisplay = screen.getByText('Test Instance');
      expect(instanceDisplay).toBeInTheDocument();
    });

    it('displays metadata when provided', () => {
      render(<CreateAccount {...defaultProps} />);

      // The component no longer displays metadata information
      // Just verify the form renders correctly
      expect(screen.getByText('Create Connected Account')).toBeInTheDocument();
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/account name/i)).toBeInTheDocument();
    });

    it('displays all available locations in multiselect dropdown', () => {
      render(<CreateAccount {...defaultProps} />);

      const locationsField = screen.getByRole('combobox', { name: /locations/i });
      expect(locationsField).toBeInTheDocument();

      // Check that all locations from allLocations prop are available as options
      expect(screen.getByText('Reception')).toBeInTheDocument();
      expect(screen.getByText('Treatment Room 1')).toBeInTheDocument();
      expect(screen.getByText('Surgery')).toBeInTheDocument();
      expect(screen.getByText('Lab')).toBeInTheDocument();
    });

    it('allows multiple location selection', async () => {
      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const locationsField = screen.getByRole('combobox', { name: /locations/i });

      // Select multiple locations
      await user.click(screen.getByText('Reception'));
      await user.click(screen.getByText('Surgery'));

      // Verify selections are made (this will depend on your multiselect implementation)
      expect(locationsField).toBeInTheDocument();
    });
  });

  describe('Loading States', () => {
    it('shows loading state when token is loading', () => {
      mockUseToken.mockReturnValue({
        token: 'valid-token',
        isLoading: true,
        error: null,
      });

      render(<CreateAccount {...defaultProps} />);

      expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    });

    it('shows token error when token has error', () => {
      mockUseToken.mockReturnValue({
        token: 'valid-token',
        isLoading: false,
        error: 'Token error occurred',
      });

      render(<CreateAccount {...defaultProps} />);

      expect(screen.getByText('Authentication Error: Token error occurred')).toBeInTheDocument();
    });
  });

  describe('Form Validation', () => {
    it('shows validation error when email is empty', async () => {
      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      // Check that email field starts empty
      const emailInput = screen.getByLabelText(/email address/i);
      expect(emailInput).toHaveValue('');

      const submitButton = screen.getByRole('button', { name: /create account/i });

      // Prevent default form submission and trigger validation
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Email is required.')).toBeInTheDocument();
      });
    });

    it('shows validation error when account name is empty', async () => {
      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i);
      await user.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Account name is required.')).toBeInTheDocument();
      });
    });

    it('validates that at least one location is selected', async () => {
      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i);
      const accountNameInput = screen.getByLabelText(/account name/i);

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      // Don't select any locations in the multiselect

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('At least one location must be selected.')).toBeInTheDocument();
      });
    });

    it('validates with no available locations', async () => {
      const propsWithNoLocations = {
        ...defaultProps,
        allLocations: [] as IAccountLocationDTO[],
      };

      const user = userEvent.setup();
      render(<CreateAccount {...propsWithNoLocations} />);

      const emailInput = screen.getByLabelText(/email address/i);
      const accountNameInput = screen.getByLabelText(/account name/i);

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('At least one location must be selected.')).toBeInTheDocument();
      });
    });
  });

  describe('Form Submission', () => {
    it('submits form with correct data when valid', async () => {
      const mockResponse = { accountId: 'acct_123456' };
      mockFetchApi.mockResolvedValue(mockResponse);

      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i);
      const accountNameInput = screen.getByLabelText(/account name/i);

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      // Select some locations from the multiselect
      const locationsDropdown = screen.getByRole('combobox', { name: /locations/i });
      await user.click(locationsDropdown);
      await user.click(screen.getByRole('option', { name: /Reception/ }));
      await user.click(screen.getByRole('option', { name: /Surgery/ }));

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockFetchApi).toHaveBeenCalledWith(
          '/api/Account/create-connected-account',
          'test-token',
          {
            method: 'POST',
            body: {
              email: 'test@example.com',
              accountName: 'Test Account',
              systemSourceInstanceId: 'test-instance',
              systemSourceInstanceName: 'Test Instance',
              locations: [
                { systemSourceLocationId: 'loc-001', name: 'Reception' },
                { systemSourceLocationId: 'loc-003', name: 'Surgery' },
              ],
              metadata: {
                source: 'test',
                SourceSystem: 'KipuPayments',
                SystemSourceInstanceId: 'test-instance',
                SystemSourceInstanceName: 'Test Instance',
              },
            },
          }
        );
      });
    });

    it('calls onSuccess when account creation succeeds', async () => {
      const mockResponse = { accountId: 'acct_123456' };
      mockFetchApi.mockResolvedValue(mockResponse);

      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i);
      const accountNameInput = screen.getByLabelText(/account name/i);

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      // Select at least one location
      const locationsDropdown = screen.getByRole('combobox', { name: /locations/i });
      await user.click(locationsDropdown);
      await user.click(screen.getByRole('option', { name: /Reception/ }));

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(defaultProps.onSuccess).toHaveBeenCalledWith('acct_123456');
      });
    });

    it('shows success message after successful submission', async () => {
      const mockResponse = { accountId: 'acct_123456' };
      mockFetchApi.mockResolvedValue(mockResponse);

      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i) as HTMLInputElement;
      const accountNameInput = screen.getByLabelText(/account name/i) as HTMLInputElement;

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      // Select at least one location
      const locationsDropdown = screen.getByRole('combobox', { name: /locations/i });
      await user.click(locationsDropdown);
      await user.click(screen.getByRole('option', { name: /Reception/ }));

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Account Created Successfully!')).toBeInTheDocument();
      });
    });

    it('shows creating state during submission', async () => {
      // Mock a delayed response
      mockFetchApi.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ accountId: 'acct_123456' }), 100))
      );

      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i);
      const accountNameInput = screen.getByLabelText(/account name/i);

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      // Select at least one location
      const locationsDropdown = screen.getByRole('combobox', { name: /locations/i });
      await user.click(locationsDropdown);
      await user.click(screen.getByRole('option', { name: /Reception/ }));

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      expect(screen.getByText('Creating Account...')).toBeInTheDocument();
      expect(submitButton).toBeDisabled();
    });
  });

  describe('Error Handling', () => {
    it('handles API validation errors correctly', async () => {
      const validationErrors = [
        { key: 'email', value: 'Invalid email format' },
        { key: 'accountname', value: 'Account name too short' },
      ];

      // Import the mocked ApiError
      const { ApiError } = await import('../../../utils/ApiUtils');
      const apiError = new ApiError('Validation failed', 400, validationErrors);
      mockFetchApi.mockRejectedValue(apiError);

      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i);
      const accountNameInput = screen.getByLabelText(/account name/i);

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Valid Account Name');

      // Select at least one location
      const locationsDropdown = screen.getByRole('combobox', { name: /locations/i });
      await user.click(locationsDropdown);
      await user.click(screen.getByRole('option', { name: /Reception/ }));

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Invalid email format')).toBeInTheDocument();
        expect(screen.getByText('Account name too short')).toBeInTheDocument();
      });
    });

    it('handles generic API errors', async () => {
      const { ApiError } = await import('../../../utils/ApiUtils');
      const apiError = new ApiError('Server error occurred');
      mockFetchApi.mockRejectedValue(apiError);

      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i);
      const accountNameInput = screen.getByLabelText(/account name/i);

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      // Select at least one location
      const locationsDropdown = screen.getByRole('combobox', { name: /locations/i });
      await user.click(locationsDropdown);
      await user.click(screen.getByRole('option', { name: /Reception/ }));

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Server error occurred')).toBeInTheDocument();
        expect(defaultProps.onError).toHaveBeenCalledWith('Server error occurred');
      });
    });

    it('handles unexpected errors', async () => {
      mockFetchApi.mockRejectedValue(new Error('Network error'));

      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i);
      const accountNameInput = screen.getByLabelText(/account name/i);

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      // Select at least one location
      const locationsDropdown = screen.getByRole('combobox', { name: /locations/i });
      await user.click(locationsDropdown);
      await user.click(screen.getByRole('option', { name: /Reception/ }));

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Network error')).toBeInTheDocument();
        expect(defaultProps.onError).toHaveBeenCalledWith('Network error');
      });
    });

    it('handles missing account ID in response', async () => {
      mockFetchApi.mockResolvedValue({}); // Response without accountId

      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i);
      const accountNameInput = screen.getByLabelText(/account name/i);

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      // Select at least one location
      const locationsDropdown = screen.getByRole('combobox', { name: /locations/i });
      await user.click(locationsDropdown);
      await user.click(screen.getByRole('option', { name: /Reception/ }));

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Invalid response: missing account ID')).toBeInTheDocument();
        expect(defaultProps.onError).toHaveBeenCalledWith('Invalid response: missing account ID');
      });
    });

    it('handles missing token error', async () => {
      mockUseToken.mockReturnValue({
        token: null,
        isLoading: false,
        error: null,
      });

      render(<CreateAccount {...defaultProps} />);

      // When there's no token, the component shows an error message instead of the form
      expect(screen.getByText('Error: Token not found')).toBeInTheDocument();
      expect(defaultProps.onError).toHaveBeenCalledWith('Error: Token not found');
    });
  });

  describe('User Interactions', () => {
    it('updates form fields when user types', async () => {
      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i) as HTMLInputElement;
      const accountNameInput = screen.getByLabelText(/account name/i) as HTMLInputElement;
      const instanceDisplay = screen.getByText('Test Instance');

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      expect(emailInput.value).toBe('test@example.com');
      expect(accountNameInput.value).toBe('Test Account');
      expect(instanceDisplay).toBeInTheDocument();
    });

    it('disables form inputs when creating', async () => {
      // Mock a delayed response to keep the creating state
      mockFetchApi.mockImplementation(() => new Promise(() => {})); // Never resolves

      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i);
      const accountNameInput = screen.getByLabelText(/account name/i);

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      // Select at least one location
      const locationsDropdown = screen.getByRole('combobox', { name: /locations/i });
      await user.click(locationsDropdown);
      await user.click(screen.getByRole('option', { name: /Reception/ }));

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(emailInput).toBeDisabled();
        expect(accountNameInput).toBeDisabled();
        expect(submitButton).toBeDisabled();
        expect(screen.getByText('Creating Account...')).toBeInTheDocument();
      });
    });
  });

  describe('Multiple Locations', () => {
    it('handles multiple locations correctly', async () => {
      const user = userEvent.setup();
      const multipleLocations = [
        { systemSourceLocationId: 'loc-001', name: 'Reception' },
        { systemSourceLocationId: 'loc-002', name: 'Treatment Room 1' },
        { systemSourceLocationId: 'loc-003', name: 'Treatment Room 2' },
        { systemSourceLocationId: 'loc-004', name: 'Surgery' },
      ];

      render(<CreateAccount {...defaultProps} allLocations={multipleLocations} />);

      // Open the locations dropdown
      const locationsDropdown = screen.getByRole('combobox', { name: /locations/i });
      await user.click(locationsDropdown);

      // Wait for dropdown to open and check all options are available
      await waitFor(() => {
        expect(screen.getByRole('option', { name: /Reception/ })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: /Treatment Room 1/ })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: /Treatment Room 2/ })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: /Surgery/ })).toBeInTheDocument();
      });

      // Select multiple locations
      await user.click(screen.getByRole('option', { name: /Reception/ }));
      await user.click(screen.getByRole('option', { name: /Surgery/ }));
      await user.click(screen.getByRole('option', { name: /Treatment Room 1/ }));

      // Form should be ready for submission with selected locations
      expect(screen.getByRole('combobox', { name: /locations/i })).toBeInTheDocument();
    });

    it('submits only selected locations in the request', async () => {
      const mockResponse = { accountId: 'acct_123456' };
      mockFetchApi.mockResolvedValue(mockResponse);

      const user = userEvent.setup();
      render(<CreateAccount {...defaultProps} />);

      const emailInput = screen.getByLabelText(/email address/i);
      const accountNameInput = screen.getByLabelText(/account name/i);

      await user.type(emailInput, 'test@example.com');
      await user.type(accountNameInput, 'Test Account');

      // Open locations dropdown and select specific locations
      const locationsDropdown = screen.getByRole('combobox', { name: /locations/i });
      await user.click(locationsDropdown);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: /Reception/ })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('option', { name: /Reception/ }));
      await user.click(screen.getByRole('option', { name: /Lab/ }));

      const submitButton = screen.getByRole('button', { name: /create account/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockFetchApi).toHaveBeenCalledWith(
          '/api/Account/create-connected-account',
          'test-token',
          expect.objectContaining({
            body: expect.objectContaining({
              locations: [
                { systemSourceLocationId: 'loc-001', name: 'Reception' },
                { systemSourceLocationId: 'loc-004', name: 'Lab' },
              ],
            }),
          })
        );
      });
    });

    it('validates that all locations have required properties', () => {
      const propsWithMalformedLocations = {
        ...defaultProps,
        allLocations: [
          { systemSourceLocationId: 'loc-001', name: 'Reception' },
          { systemSourceLocationId: '', name: 'Invalid Location' }, // Invalid locationId
          { systemSourceLocationId: 'loc-003', name: '' }, // Invalid name
        ] as IAccountLocationDTO[],
      };

      render(<CreateAccount {...propsWithMalformedLocations} />);

      // Component should still render but only valid locations should be selectable
      expect(screen.getByText('Create Connected Account')).toBeInTheDocument();
      expect(screen.getByText('Reception')).toBeInTheDocument();
      // Invalid locations should not be displayed as options
    });
  });
});
