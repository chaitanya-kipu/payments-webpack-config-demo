import { Elements } from '@stripe/react-stripe-js';
import { loadStripe, type StripeElementsOptions } from '@stripe/stripe-js';
import { useMemo, useState, useEffect, useCallback } from 'react';
import { useToken } from '../../hooks/useToken';
import { useAccountId } from '../../hooks/useAccountId';
import CheckoutForm, { type SystemSourceUserDTO } from './CheckoutForm';
import type { CreatePaymentIntentPatientDTO } from './models/CreatePaymentIntentPatientDTO';
import LoadingIcon from '../LoadingIcon/LoadingIcon';
import DisplayMessage from '../DisplayMessage/DisplayMessage';

interface IProps {
  getToken: () => Promise<string>;
  instanceId: string;
  locationId: string;
  amount: number;
  currency: string;
  returnUrl?: string;
  metadata?: Record<string, string>;
  patient: CreatePaymentIntentPatientDTO;
  systemSourceUser: SystemSourceUserDTO;
  onSuccess?: () => void;
}

export default function OnlinePayment({
  getToken,
  instanceId,
  locationId,
  amount,
  currency,
  returnUrl,
  metadata,
  patient,
  systemSourceUser,
  onSuccess,
}: IProps) {
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const { token, isLoading, error } = useToken({
    getToken,
    onError: (error) => console.error(error),
  });

  const { accountId, accountIdLoading, accountIdError } = useAccountId(
    token,
    instanceId,
    locationId,
    true
  );

  // Validation function for required fields
  const validateRequiredFields = useCallback((): boolean => {
    const errors: string[] = [];

    // Patient validation
    if (!patient) {
      errors.push('Patient information is required');
    } else {
      if (!patient.systemSourcePatientId || patient.systemSourcePatientId.trim() === '') {
        errors.push('Patient ID is required');
      }
      if (!patient.firstName || patient.firstName.trim() === '') {
        errors.push('Patient first name is required');
      }
      if (!patient.lastName || patient.lastName.trim() === '') {
        errors.push('Patient last name is required');
      }
    }

    // SystemSourceUser validation
    if (!systemSourceUser) {
      errors.push('System source user information is required');
    } else {
      if (!systemSourceUser.id || systemSourceUser.id.trim() === '') {
        errors.push('System source user ID is required');
      }
      if (!systemSourceUser.name || systemSourceUser.name.trim() === '') {
        errors.push('System source user name is required');
      }
    }

    setValidationErrors(errors);
    return errors.length === 0;
  }, [patient, systemSourceUser]);

  // Validate on mount and when props change
  useEffect(() => {
    validateRequiredFields();
  }, [validateRequiredFields]);

  const stripePromise = useMemo(() => {
    if (!accountId) return null;
    return loadStripe(import.meta.env.VITE_REACT_APP_STRIPE_PUBLIC_KEY, {
      stripeAccount: accountId,
    });
  }, [accountId]);

  if (isLoading || accountIdLoading) return <LoadingIcon />;
  if (error) return <DisplayMessage type="error" showText={`Error: ${error}`} />;
  if (!token) return <DisplayMessage type="error" showText="Error: Token not found" />;
  if (accountIdError) return <DisplayMessage type="error" showText={`Error: ${accountIdError}`} />;
  if (!accountId) return <DisplayMessage type="error" showText="Error: Account ID not found" />;
  if (!stripePromise)
    return <DisplayMessage type="error" showText="Error: Failed to initialize Stripe" />;

  // Show validation errors if any
  if (validationErrors.length > 0) {
    return (
      <div className="validation-errors-container">
        <h2>Validation Errors</h2>
        <div className="validation-errors">
          {validationErrors.map((error, index) => (
            <div key={index} className="error-message">
              {error}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const options: StripeElementsOptions = {
    mode: 'payment',
    amount: Math.round(amount * 100), //stripe requires amount in cents
    currency: currency,
    paymentMethodCreation: 'manual',
    paymentMethodTypes: ['card', 'us_bank_account'],
    appearance: {
      theme: 'stripe',
      variables: {
        colorPrimary: '#6c18c9',
        colorBackground: '#ffffff',
        colorText: '#30313d',
        colorDanger: '#df1b41',
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
        spacingUnit: '4px',
        borderRadius: '6px',
      },
      rules: {
        '.Tab': {
          backgroundColor: '#6c18c9',
          color: '#ffffff',
          borderColor: '#6c18c9',
        },
        '.Tab:hover': {
          backgroundColor: '#5a15a7',
          color: '#ffffff',
        },
        '.Tab--selected': {
          backgroundColor: '#6c18c9',
          color: '#ffffff',
        },
        '.Input': {
          backgroundColor: '#ffffff',
          borderColor: '#e0e0e0',
        },
        '.Input:focus': {
          borderColor: '#6c18c9',
          boxShadow: '0 0 0 1px #6c18c9',
        },
      },
    },
  };

  return (
    <Elements stripe={stripePromise} options={options}>
      <CheckoutForm
        returnUrl={returnUrl}
        accountId={accountId!}
        instanceId={instanceId}
        locationId={locationId}
        token={token}
        amount={amount}
        currency={currency}
        metadata={metadata}
        patient={patient}
        systemSourceUser={systemSourceUser}
        onSuccess={onSuccess}
      />
    </Elements>
  );
}
