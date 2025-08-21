import { formatAmount } from '../../utils/CurrencyUtils';
import styles from './CheckoutForm.module.css';

interface PaymentDetails {
  amount: number;
  currency: string;
  paymentId: string;
  paymentMethod: string;
  date: Date;
}

interface PaymentSuccessDetailsProps {
  paymentDetails: PaymentDetails;
}

export default function PaymentSuccessDetails({ paymentDetails }: PaymentSuccessDetailsProps) {
  return (
    <div className={styles.successMessage}>
      <div className={styles.successIcon}>✓</div>
      <h2>Payment Successful!</h2>
      <p>Thank you for your payment.</p>

      <div className={styles.paymentDetails}>
        <h3>Transaction Details</h3>
        <div className={styles.summaryRow}>
          <span className={styles.summaryLabel}>Payment Method:</span>
          <span className={styles.summaryValue}>{paymentDetails.paymentMethod}</span>
        </div>

        <div className={styles.detailRow}>
          <span className={styles.detailLabel}>Amount:</span>
          <span className={styles.detailValue}>
            {formatAmount(paymentDetails.amount, paymentDetails.currency)}
          </span>
        </div>
        <div className={styles.detailRow}>
          <span className={styles.detailLabel}>Date:</span>
          <span className={styles.detailValue}>
            {paymentDetails.date.toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>
        <div className={styles.detailRow}>
          <span className={styles.detailLabel}>Confirmation Number:</span>
          <span className={`${styles.detailValue} ${styles.confirmationNumber}`}>
            {paymentDetails.paymentId}
          </span>
        </div>
      </div>
    </div>
  );
}
