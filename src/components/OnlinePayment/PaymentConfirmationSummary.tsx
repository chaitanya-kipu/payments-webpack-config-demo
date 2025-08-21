import type { ConfirmationToken } from '@stripe/stripe-js';
import { formatAmount } from '../../utils/CurrencyUtils';
import styles from './CheckoutForm.module.css';
import DisplayMessage from '../DisplayMessage/DisplayMessage';

interface ConfirmationTokenSummary {
  cardBrand: string;
  cardExpirationMonth: string;
  cardExpirationYear: string;
  cardLast4: string;
  billingZipCode: string;
  confirmationToken: ConfirmationToken;
}

interface PaymentConfirmationSummaryProps {
  confirmationSummary: ConfirmationTokenSummary;
  amount: number;
  currency: string;
  loading?: boolean;
  errorMessage?: string;
  onBack?: () => void;
  onConfirm?: () => void;
  showButtons?: boolean; // New prop to control button display
}

export default function PaymentConfirmationSummary({
  confirmationSummary,
  amount,
  currency,
  loading = false,
  errorMessage,
  onBack,
  onConfirm,
  showButtons = true,
}: PaymentConfirmationSummaryProps) {
  return (
    <div className={styles.summaryContainer}>
      <h2 className={styles.summaryTitle}>Payment Summary</h2>

      <div className={styles.summaryDetails}>
        <div className={styles.summaryRow}>
          <span className={styles.summaryLabel}>Date:</span>
          <span className={styles.summaryValue}>{new Date().toLocaleDateString('en-US')}</span>
        </div>
        <div className={styles.summaryRow}>
          <span className={styles.summaryLabel}>Payment Method:</span>
          <span className={styles.summaryValue}>
            {confirmationSummary.cardBrand?.toUpperCase() ?? 'UNKNOWN'}{' '}
            {confirmationSummary.cardLast4}
          </span>
        </div>
        <div className={styles.summaryRow}>
          <span className={styles.summaryLabel}>Card Expiration:</span>
          <span className={styles.summaryValue}>
            {confirmationSummary.cardExpirationMonth}/{confirmationSummary.cardExpirationYear}
          </span>
        </div>
        <div className={styles.summaryRow}>
          <span className={styles.summaryLabel}>Billing Zip Code:</span>
          <span className={styles.summaryValue}>{confirmationSummary.billingZipCode}</span>
        </div>
        <div className={styles.summaryRow}>
          <span className={`${styles.summaryLabel} ${styles.total}`}>Total Amount:</span>
          <span className={`${styles.summaryValue} ${styles.total}`}>
            {formatAmount(amount, currency)}
          </span>
        </div>
      </div>

      {showButtons && (
        <div className={styles.buttonGroup}>
          <button className={`${styles.button} ${styles.secondary}`} onClick={onBack}>
            Back
          </button>
          <button
            className={`${styles.button} ${styles.primary}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : 'Confirm Payment'}
          </button>
        </div>
      )}
      {errorMessage && <DisplayMessage type="error" showText={errorMessage} />}
    </div>
  );
}
