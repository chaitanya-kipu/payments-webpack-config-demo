import { useState } from 'react';
import OnlinePayment from './OnlinePayment';
import { formatCurrencyInput } from '../../utils/CurrencyUtils';
import styles from './OnlinePaymentWithCustomAmount.module.css';
import type { CreatePaymentIntentPatientDTO } from './models/CreatePaymentIntentPatientDTO';
import type { SystemSourceUserDTO } from './CheckoutForm';
import DisplayMessage from '../DisplayMessage/DisplayMessage';

interface IProps {
  getToken: () => Promise<string>;
  instanceId: string;
  locationId: string;
  currency?: string;
  returnUrl?: string;
  metadata?: Record<string, string>;
  patient: CreatePaymentIntentPatientDTO;
  systemSourceUser: SystemSourceUserDTO;
  onSuccess?: () => void;
  startPaymentButtonText?: string;
}

export default function OnlinePaymentWithCustomAmount({
  getToken,
  instanceId,
  locationId,
  currency = 'usd',
  returnUrl,
  metadata,
  patient,
  systemSourceUser,
  onSuccess,
  startPaymentButtonText,
}: IProps) {
  const [amountInput, setAmountInput] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');
  const [showPayment, setShowPayment] = useState<boolean>(false);
  const [parsedAmount, setParsedAmount] = useState<number>(0);

  const validateAmount = (value: string): boolean => {
    setValidationError('');

    if (!value || value.trim() === '') {
      setValidationError('Payment amount is required');
      return false;
    }

    const numericValue = parseFloat(value);

    if (isNaN(numericValue)) {
      setValidationError('Please enter a valid amount');
      return false;
    }

    if (numericValue < 0.5) {
      setValidationError('Amount must be at least $0.50');
      return false;
    }

    if (numericValue > 999999.99) {
      setValidationError('Amount cannot exceed $999,999.99');
      return false;
    }

    // Check decimal places
    const decimalPlaces = (value.split('.')[1] || '').length;
    if (decimalPlaces > 2) {
      setValidationError('Amount cannot have more than 2 decimal places');
      return false;
    }

    return true;
  };

  const handleAmountChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const formattedValue = formatCurrencyInput(event.target.value);
    setAmountInput(formattedValue);

    if (validationError) {
      setValidationError('');
    }
  };

  const handleStartPayment = () => {
    if (!validateAmount(amountInput)) {
      return;
    }

    const amount = parseFloat(amountInput);
    setParsedAmount(amount);
    setShowPayment(true);
  };

  const handleBackToAmountEntry = () => {
    setShowPayment(false);
  };

  const handlePaymentSuccess = () => {
    if (onSuccess) {
      onSuccess();
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleStartPayment();
    }
  };

  if (showPayment) {
    return (
      <div className={styles.onlinePaymentWithCustomAmount}>
        <div className={styles.backButtonContainer}>
          <button
            className={`${styles.button} ${styles.secondary} ${styles.backButton}`}
            onClick={handleBackToAmountEntry}
          >
            ← Back to Amount Entry
          </button>
        </div>
        <OnlinePayment
          getToken={getToken}
          instanceId={instanceId}
          locationId={locationId}
          amount={parsedAmount}
          currency={currency}
          returnUrl={returnUrl}
          metadata={metadata}
          patient={patient}
          systemSourceUser={systemSourceUser}
          onSuccess={handlePaymentSuccess}
        />
      </div>
    );
  }

  return (
    <div className={styles.onlinePaymentWithCustomAmount}>
      <div className={styles.amountEntryContainer}>
        <h2 className={styles.amountEntryTitle}>Enter Payment Amount</h2>

        <div className={styles.amountInputContainer}>
          <label htmlFor="payment-amount" className={styles.amountLabel}>
            Payment Amount
          </label>
          <div className={styles.currencyInputWrapper}>
            <span className={styles.currencySymbol}>$</span>
            <input
              id="payment-amount"
              type="text"
              value={amountInput}
              onChange={handleAmountChange}
              onKeyDown={handleKeyPress}
              placeholder="0.00"
              className={`${styles.amountInput} ${validationError ? styles.error : ''}`}
              autoFocus
            />
          </div>

          {validationError && <DisplayMessage type="error" showText={validationError} />}
        </div>

        <button
          type="button"
          className={`${styles.button} ${styles.primary} ${styles.startPaymentButton}`}
          onClick={handleStartPayment}
          disabled={!amountInput.trim()}
        >
          {startPaymentButtonText || 'Start Payment'}
        </button>
      </div>
    </div>
  );
}
