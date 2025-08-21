import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import PaymentSuccessDetails from './PaymentSuccessDetails';

// Mock the CurrencyUtils module
vi.mock('../../utils/CurrencyUtils', () => ({
  formatAmount: vi.fn(
    (amount: number, currency: string) =>
      `${currency === 'USD' ? '$' : currency} ${amount.toFixed(2)}`
  ),
}));

describe('PaymentSuccessDetails', () => {
  const mockPaymentDetails = {
    amount: 100.5,
    currency: 'USD',
    paymentId: 'pi_test_123456',
    paymentMethod: 'VISA 4242',
    date: new Date('2024-01-15T10:30:00Z'),
  };

  it('renders success message and transaction details', () => {
    render(<PaymentSuccessDetails paymentDetails={mockPaymentDetails} />);

    // Check success message elements
    expect(screen.getByText('✓')).toBeInTheDocument();
    expect(screen.getByText('Payment Successful!')).toBeInTheDocument();
    expect(screen.getByText('Thank you for your payment.')).toBeInTheDocument();

    // Check transaction details section
    expect(screen.getByText('Transaction Details')).toBeInTheDocument();
  });

  it('displays payment method correctly', () => {
    render(<PaymentSuccessDetails paymentDetails={mockPaymentDetails} />);

    const paymentMethodLabel = screen.getByText('Payment Method:');
    expect(paymentMethodLabel).toBeInTheDocument();
    expect(screen.getByText('VISA 4242')).toBeInTheDocument();
  });

  it('displays formatted amount correctly', () => {
    render(<PaymentSuccessDetails paymentDetails={mockPaymentDetails} />);

    const amountLabel = screen.getByText('Amount:');
    expect(amountLabel).toBeInTheDocument();
    expect(screen.getByText('$ 100.50')).toBeInTheDocument();
  });

  it('displays formatted date correctly', () => {
    render(<PaymentSuccessDetails paymentDetails={mockPaymentDetails} />);

    const dateLabel = screen.getByText('Date:');
    expect(dateLabel).toBeInTheDocument();
    // Check that date is formatted properly
    expect(screen.getByText(/January 15, 2024/)).toBeInTheDocument();
  });

  it('displays confirmation number correctly', () => {
    render(<PaymentSuccessDetails paymentDetails={mockPaymentDetails} />);

    const confirmationLabel = screen.getByText('Confirmation Number:');
    expect(confirmationLabel).toBeInTheDocument();
    expect(screen.getByText('pi_test_123456')).toBeInTheDocument();
  });

  it('handles different currencies correctly', () => {
    const eurPaymentDetails = {
      ...mockPaymentDetails,
      currency: 'EUR',
      amount: 85.75,
    };

    render(<PaymentSuccessDetails paymentDetails={eurPaymentDetails} />);

    expect(screen.getByText('EUR 85.75')).toBeInTheDocument();
  });

  it('handles different payment methods correctly', () => {
    const mastercardPaymentDetails = {
      ...mockPaymentDetails,
      paymentMethod: 'MASTERCARD 1234',
    };

    render(<PaymentSuccessDetails paymentDetails={mastercardPaymentDetails} />);

    expect(screen.getByText('MASTERCARD 1234')).toBeInTheDocument();
  });
});
