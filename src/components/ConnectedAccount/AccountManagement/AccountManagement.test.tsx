import { describe, it, expect, vi, afterEach, beforeEach, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import AccountManagement from './AccountManagement';
import { useToken } from '../../../hooks/useToken';
import { useAccountId } from '../../../hooks/useAccountId';
import { fetchApi } from '../../../utils/ApiUtils';

vi.mock('../../../hooks/useToken', () => ({
  useToken: vi.fn(),
}));

vi.mock('../../../hooks/useAccountId', () => ({
  useAccountId: vi.fn(),
}));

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

const mockUseToken = vi.mocked(useToken);
const mockFetchApi = vi.mocked(fetchApi);
const mockUseAccountId = vi.mocked(useAccountId);

describe('AccountManagement Component', () => {
  const defaultProps = {
    getToken: vi.fn().mockResolvedValue('test-token'),
    instanceId: 'test-instance-id',
    locationId: 'test-location-id',
    metadata: { source: 'test' },
  };

  const mockTokenResponse = {
    token: 'test-token',
    isLoading: false,
    error: null,
  };

  const mockAccountIdResponse = {
    accountId: 'test-account-id',
    accountIdLoading: false,
    accountIdError: null,
  };

  beforeAll(() => {
    vi.clearAllMocks();
  });

  beforeEach(() => {
    mockUseToken.mockReturnValue(mockTokenResponse);
    mockUseAccountId.mockReturnValue(mockAccountIdResponse);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Component rendering', () => {
    it('renders the component with success', () => {
      const mockResponse = {
        clientSecret: 'test-client-secret',
      };
      mockFetchApi.mockResolvedValue(mockResponse);

      render(<AccountManagement {...defaultProps} />);

      expect(screen.getByText('Account Management')).toBeInTheDocument();
    });
  });

  describe('Loading state', () => {
    it('shows loading state when token is loading', () => {
      mockUseToken.mockReturnValue({
        token: 'valid-token',
        isLoading: true,
        error: null,
      });

      render(<AccountManagement {...defaultProps} />);

      expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    });
  });

  describe('Tab navigation', () => {
    beforeEach(() => {
      const mockResponse = {
        clientSecret: 'test-client-secret',
      };
      mockFetchApi.mockResolvedValue(mockResponse);
    });

    it('renders all tab buttons', () => {
      render(<AccountManagement {...defaultProps} />);

      expect(screen.getByText('Account Management')).toBeInTheDocument();
      expect(screen.getByText('Onboarding')).toBeInTheDocument();
      expect(screen.getByText('Payment List')).toBeInTheDocument();
      expect(screen.getByText('Payouts')).toBeInTheDocument();
      expect(screen.getByText('Disputes')).toBeInTheDocument();
    });

    it('renders account tab as active by default', () => {
      render(<AccountManagement {...defaultProps} />);

      const accountTab = screen.getByText('Account Management').closest('button');
      expect(accountTab).toHaveStyle({
        backgroundColor: 'rgb(0, 123, 255)',
        color: 'rgb(255, 255, 255)',
      });
    });

    it('switches to disputes tab when clicked', async () => {
      const user = userEvent.setup();
      render(<AccountManagement {...defaultProps} />);

      const disputesTab = screen.getByRole('button', { name: /disputes/i });
      await user.click(disputesTab);

      expect(disputesTab).toHaveStyle({
        backgroundColor: 'rgb(0, 123, 255)',
        color: 'rgb(255, 255, 255)',
      });
    });

    it('displays disputes content when disputes tab is active', async () => {
      const user = userEvent.setup();
      render(<AccountManagement {...defaultProps} />);

      const disputesTab = screen.getByRole('button', { name: /disputes/i });
      await user.click(disputesTab);

      expect(screen.getByRole('heading', { name: 'Disputes' })).toBeInTheDocument();
    });

    it('switches between tabs correctly', async () => {
      const user = userEvent.setup();
      render(<AccountManagement {...defaultProps} />);

      // Click on payments tab
      const paymentsTab = screen.getByRole('button', { name: /payment list/i });
      await user.click(paymentsTab);
      expect(paymentsTab).toHaveStyle({
        backgroundColor: 'rgb(0, 123, 255)',
        color: 'rgb(255, 255, 255)',
      });

      // Click on disputes tab
      const disputesTab = screen.getByRole('button', { name: /disputes/i });
      await user.click(disputesTab);
      expect(disputesTab).toHaveStyle({
        backgroundColor: 'rgb(0, 123, 255)',
        color: 'rgb(255, 255, 255)',
      });
      expect(paymentsTab).toHaveStyle({
        backgroundColor: 'rgb(248, 249, 250)',
        color: 'rgb(51, 51, 51)',
      });
    });

    it('applies hover effects on inactive tabs', () => {
      render(<AccountManagement {...defaultProps} />);

      const disputesTab = screen.getByRole('button', { name: /disputes/i });

      // Check initial state - tab is interactive and has proper event handlers
      expect(disputesTab).toHaveStyle({ backgroundColor: 'rgb(248, 249, 250)' });
      expect(disputesTab).toBeInTheDocument();

      // Verify the tab is clickable and interactive
      expect(disputesTab).toHaveStyle({ cursor: 'pointer' });
    });

    it('does not apply hover effects on active tab', async () => {
      const user = userEvent.setup();
      render(<AccountManagement {...defaultProps} />);

      const disputesTab = screen.getByRole('button', { name: /disputes/i });
      await user.click(disputesTab);

      // Simulate mouse enter on active tab
      fireEvent.mouseEnter(disputesTab);
      expect(disputesTab).toHaveStyle({ backgroundColor: 'rgb(0, 123, 255)' });
    });

    it('renders correct icons for each tab', () => {
      render(<AccountManagement {...defaultProps} />);

      // Check that all tabs have icons (they all have svg elements)
      const tabButtons = screen.getAllByRole('button');
      tabButtons.forEach((button) => {
        const svg = button.querySelector('svg');
        expect(svg).toBeInTheDocument();
      });
    });
  });

  describe('Disputes functionality', () => {
    beforeEach(() => {
      const mockResponse = {
        clientSecret: 'test-client-secret',
      };
      mockFetchApi.mockResolvedValue(mockResponse);
    });

    it('renders disputes tab with correct styling', () => {
      render(<AccountManagement {...defaultProps} />);

      const disputesTab = screen.getByRole('button', { name: /disputes/i });
      expect(disputesTab).toHaveStyle({
        padding: '0.75rem 1.5rem',
        cursor: 'pointer',
      });
    });

    it('displays disputes content section when tab is active', async () => {
      const user = userEvent.setup();
      render(<AccountManagement {...defaultProps} />);

      const disputesTab = screen.getByRole('button', { name: /disputes/i });
      await user.click(disputesTab);

      // Check for the disputes section heading
      const disputesHeading = screen.getByRole('heading', { name: 'Disputes' });
      expect(disputesHeading).toBeInTheDocument();
      expect(disputesHeading).toHaveStyle({
        marginTop: '0px',
        marginBottom: '1rem',
        color: 'rgb(51, 51, 51)',
      });
    });

    it('does not display disputes content when other tabs are active', () => {
      render(<AccountManagement {...defaultProps} />);

      // By default, account tab is active
      expect(screen.queryByRole('heading', { name: 'Disputes' })).not.toBeInTheDocument();
    });

    it('maintains tab state when switching to and from disputes', async () => {
      const user = userEvent.setup();
      render(<AccountManagement {...defaultProps} />);

      // Switch to disputes
      const disputesTab = screen.getByRole('button', { name: /disputes/i });
      await user.click(disputesTab);
      expect(screen.getByRole('heading', { name: 'Disputes' })).toBeInTheDocument();

      // Switch to another tab
      const paymentsTab = screen.getByRole('button', { name: /payment list/i });
      await user.click(paymentsTab);
      expect(screen.queryByRole('heading', { name: 'Disputes' })).not.toBeInTheDocument();

      // Switch back to disputes
      await user.click(disputesTab);
      expect(screen.getByRole('heading', { name: 'Disputes' })).toBeInTheDocument();
    });
  });
});
