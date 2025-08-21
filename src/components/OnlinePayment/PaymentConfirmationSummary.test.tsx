import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ConfirmationToken } from '@stripe/stripe-js';

import PaymentConfirmationSummary from './PaymentConfirmationSummary';

// Mock the CurrencyUtils module
vi.mock('../../utils/CurrencyUtils', () => ({
  formatAmount: vi.fn((amount: number, currency: string) => `$${amount.toFixed(2)} ${currency}`),
}));

describe('PaymentConfirmationSummary', () => {
  const mockConfirmationSummary = {
    cardBrand: 'visa',
    cardExpirationMonth: '12',
    cardExpirationYear: '2025',
    cardLast4: '4242',
    billingZipCode: '90210',
    confirmationToken: {
      id: 'ct_test_123',
    } as Partial<ConfirmationToken> as ConfirmationToken, // Use partial mock for test simplicity
  };

  const defaultProps = {
    confirmationSummary: mockConfirmationSummary,
    amount: 100.5,
    currency: 'USD',
    loading: false,
    onBack: vi.fn(),
    onConfirm: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders payment summary with all details', () => {
    render(<PaymentConfirmationSummary {...defaultProps} />);

    expect(screen.getByText('Payment Summary')).toBeInTheDocument();
    expect(screen.getByText('VISA 4242')).toBeInTheDocument();
    expect(screen.getByText('12/2025')).toBeInTheDocument();
    expect(screen.getByText('90210')).toBeInTheDocument();
    expect(screen.getByText('$100.50 USD')).toBeInTheDocument();
  });

  it('displays payment method correctly', () => {
    render(<PaymentConfirmationSummary {...defaultProps} />);

    expect(screen.getByText('Payment Method:')).toBeInTheDocument();
    expect(screen.getByText('VISA 4242')).toBeInTheDocument();
  });

  it('displays card expiration correctly', () => {
    render(<PaymentConfirmationSummary {...defaultProps} />);

    expect(screen.getByText('Card Expiration:')).toBeInTheDocument();
    expect(screen.getByText('12/2025')).toBeInTheDocument();
  });

  it('displays billing zip code correctly', () => {
    render(<PaymentConfirmationSummary {...defaultProps} />);

    expect(screen.getByText('Billing Zip Code:')).toBeInTheDocument();
    expect(screen.getByText('90210')).toBeInTheDocument();
  });

  it('displays total amount correctly', () => {
    render(<PaymentConfirmationSummary {...defaultProps} />);

    expect(screen.getByText('Total Amount:')).toBeInTheDocument();
    expect(screen.getByText('$100.50 USD')).toBeInTheDocument();
  });

  it('calls onBack when back button is clicked', async () => {
    const user = userEvent.setup();
    render(<PaymentConfirmationSummary {...defaultProps} />);

    const backButton = screen.getByRole('button', { name: /back/i });
    await user.click(backButton);

    expect(defaultProps.onBack).toHaveBeenCalledTimes(1);
  });

  it('calls onConfirm when confirm button is clicked', async () => {
    const user = userEvent.setup();
    render(<PaymentConfirmationSummary {...defaultProps} />);

    const confirmButton = screen.getByRole('button', { name: /confirm payment/i });
    await user.click(confirmButton);

    expect(defaultProps.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('disables confirm button when loading', () => {
    render(<PaymentConfirmationSummary {...defaultProps} loading={true} />);

    const confirmButton = screen.getByRole('button', { name: /processing/i });
    expect(confirmButton).toBeDisabled();
    expect(confirmButton).toHaveTextContent('Processing...');
  });

  it('shows confirm payment text when not loading', () => {
    render(<PaymentConfirmationSummary {...defaultProps} loading={false} />);

    const confirmButton = screen.getByRole('button', { name: /confirm payment/i });
    expect(confirmButton).not.toBeDisabled();
    expect(confirmButton).toHaveTextContent('Confirm Payment');
  });

  it('displays error message when provided', () => {
    const errorMessage = 'Payment failed. Please try again.';
    render(<PaymentConfirmationSummary {...defaultProps} errorMessage={errorMessage} />);

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it('does not display error message when not provided', () => {
    render(<PaymentConfirmationSummary {...defaultProps} />);

    expect(screen.queryByText(/error/i)).not.toBeInTheDocument();
  });

  it('handles different card brands correctly', () => {
    const mastercardSummary = {
      ...mockConfirmationSummary,
      cardBrand: 'Mastercard',
      cardLast4: '1111',
    };

    render(
      <PaymentConfirmationSummary {...defaultProps} confirmationSummary={mastercardSummary} />
    );

    expect(screen.getByText('MASTERCARD 1111')).toBeInTheDocument();
  });

  it('handles different currencies correctly', () => {
    render(<PaymentConfirmationSummary {...defaultProps} currency="EUR" />);

    expect(screen.getByText('$100.50 EUR')).toBeInTheDocument();
  });
});
