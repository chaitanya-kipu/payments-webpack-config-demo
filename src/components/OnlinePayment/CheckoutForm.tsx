import { PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import type { ConfirmationToken } from '@stripe/stripe-js';
import { useState, useEffect } from 'react';
import { ApiError, fetchApi } from '../../utils/ApiUtils';
import { formatAmount } from '../../utils/CurrencyUtils';
import PaymentSuccessDetails from './PaymentSuccessDetails';
import PaymentConfirmationSummary from './PaymentConfirmationSummary';
import CommonForm from '../CommonForm/CommonForm';
import styles from './CheckoutForm.module.css';
import type { CreatePaymentIntentPatientDTO } from './models/CreatePaymentIntentPatientDTO';
import LoadingIcon from '../LoadingIcon/LoadingIcon';
import DisplayMessage from '../DisplayMessage/DisplayMessage';

// Utility functions for cleaning patient data
const cleanPhoneNumber = (phoneNumber?: string | null): string | null => {
  if (!phoneNumber) return null;

  // Check if it starts with + (optional)
  if (phoneNumber.startsWith('+')) {
    // Keep the + and remove all non-digit characters after it
    const afterPlus = phoneNumber.slice(1).replace(/\D/g, '');
    return afterPlus ? `+${afterPlus}` : null;
  } else {
    // Remove all non-digit characters
    const digits = phoneNumber.replace(/\D/g, '');
    return digits || null;
  }
};

const cleanSSN = (ssn?: string | null): string | null => {
  if (!ssn) return null;

  // Remove all non-digit characters
  const cleaned = ssn.replace(/\D/g, '');

  // Return null if empty after cleaning, otherwise return cleaned digits
  return cleaned || null;
};

const cleanPatientData = (
  patient: CreatePaymentIntentPatientDTO
): CreatePaymentIntentPatientDTO => {
  return {
    ...patient,
    phone: cleanPhoneNumber(patient.phone),
    ssn: cleanSSN(patient.ssn),
  };
};

// TypeScript interfaces for the new required DTOs

export interface SystemSourceUserDTO {
  id: string;
  name: string;
}

export interface CreatePaymentIntentDTO {
  clientSecret: string;
  amount: number;
  currency: string;
  status: string;
  statusDisplayString?: string;
  id: string;
}

interface ConfirmationTokenSummary {
  cardBrand: string;
  cardExpirationMonth: string;
  cardExpirationYear: string;
  cardLast4: string;
  billingZipCode: string;
  confirmationToken: ConfirmationToken;
}

interface IProps {
  returnUrl?: string;
  accountId: string;
  instanceId: string;
  locationId: string;
  token: string;
  amount: number;
  currency: string;
  metadata?: Record<string, string>;
  patient: CreatePaymentIntentPatientDTO;
  systemSourceUser: SystemSourceUserDTO;
  onSuccess?: () => void;
}

interface PaymentDetails {
  amount: number;
  currency: string;
  paymentId: string;
  paymentMethod: string;
  date: Date;
}

export default function CheckoutForm({
  returnUrl,
  accountId,
  instanceId,
  locationId,
  token,
  amount,
  currency,
  metadata,
  patient,
  systemSourceUser,
  onSuccess,
}: IProps) {
  const [errorMessage, setErrorMessage] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [confirmationSummary, setConfirmationSummary] = useState<ConfirmationTokenSummary>();
  const [displaySuccess, setDisplaySuccess] = useState(false);
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
  const [nameOnCard, setNameOnCard] = useState('');
  const [email, setEmail] = useState('');
  const [cleanedPatient, setCleanedPatient] = useState<CreatePaymentIntentPatientDTO>(patient);

  const stripe = useStripe();
  const elements = useElements();

  // Update cleaned patient data when patient prop changes
  useEffect(() => {
    setCleanedPatient(cleanPatientData(patient));
  }, [patient]);

  if (!stripe || !elements) {
    return <LoadingIcon />;
  }

  const handleError = (message: string) => {
    setLoading(false);
    setErrorMessage(message);
  };

  const fetchSummary = async (
    token: string,
    accountId: string,
    confirmationToken: ConfirmationToken
  ) => {
    const summary = await fetchApi<ConfirmationTokenSummary>(
      `/api/confirmationtoken/summary?confirmationTokenId=${confirmationToken.id}&accountId=${accountId}`,
      token
    );

    if (!summary) {
      throw new ApiError('Failed to fetch payment summary - no response data');
    }

    return summary;
  };

  const handlePaymentSubmit = async (formData: Record<string, string | string[]>) => {
    // CommonForm already handles preventDefault, so we don't need it here

    try {
      setLoading(true);
      setErrorMessage(undefined); // Clear any existing errors

      // Extract form data and update state
      const nameOnCardValue = Array.isArray(formData.nameOnCard)
        ? formData.nameOnCard[0]
        : formData.nameOnCard || '';
      const emailValue = Array.isArray(formData.email) ? formData.email[0] : formData.email || '';

      setNameOnCard(nameOnCardValue);
      setEmail(emailValue);

      // Clean patient data early so it's always done, regardless of confirmation step success
      const cleanedPatientData = cleanPatientData(patient);
      setCleanedPatient(cleanedPatientData);

      // Validate required fields (redundant with formValidation but keeps logic clear)
      if (!nameOnCardValue.trim()) {
        handleError('Name on card is required');
        return;
      }

      if (!stripe || !elements) {
        handleError('Payment system not ready. Please refresh the page and try again.');
        return;
      }

      const { error: submitError } = await elements.submit();
      if (submitError) {
        handleError(submitError.message || 'An unknown error occurred');
        return;
      }

      const { error, confirmationToken } = await stripe.createConfirmationToken({
        elements,
        params: {},
      });

      if (error) {
        handleError(error.message || 'An unknown error occurred');
        return;
      }

      const summary = await fetchSummary(token, accountId, confirmationToken);
      setConfirmationSummary({ ...summary, confirmationToken });
      setLoading(false);
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        console.error('API Error:', error.message);
        handleError(error.message || 'An unknown error occurred');
        if (error.validationErrors) {
          error.validationErrors.forEach((err) => {
            console.error(`Validation error - ${err.key}: ${err.value}`);
          });
        }
      } else {
        console.error('Unexpected error:', error);
        handleError('An unexpected error occurred. Please try again.');
      }
    }
  };

  const handleConfirm = async () => {
    if (!stripe || !confirmationSummary) {
      throw new Error('Payment system not ready or confirmation summary missing');
    }

    setLoading(true);

    try {
      // SWAGGER AUTO-GENERATED API CLIENT EXAMPLE:
      // // Configure the API client
      // kipuPaymentsApi.setBaseURL(import.meta.env.VITE_REACT_APP_API_URL);
      // kipuPaymentsApi.setAccessToken(token);

      // const response = await kipuPaymentsApi.payment.createPaymentIntent({
      //   createPaymentCommand: {
      //     amount: amount,
      //     instanceId: instanceId,
      //     locationId: locationId,
      //     currency: currency,
      //     confirmationToken: confirmationSummary.confirmationToken.id,
      //     metadata: metadata,
      //   }
      // });

      // Create metadata object with existing metadata plus new fields
      const paymentMetadata = {
        ...metadata,
        ...(nameOnCard.trim() && { NameOnCard: nameOnCard.trim() }),
        ...(email.trim() && { PayerEmail: email.trim() }),
      };

      // Use already-cleaned patient data from state (cleaned in handlePaymentSubmit)

      const response = await fetchApi<CreatePaymentIntentDTO>(
        '/api/Payment/create-payment-intent',
        token,
        {
          method: 'POST',
          body: {
            Amount: amount,
            InstanceId: instanceId,
            LocationId: locationId,
            Patient: cleanedPatient,
            SystemSourceUser: systemSourceUser,
            Currency: currency,
            ConfirmationToken: confirmationSummary.confirmationToken.id,
            Metadata: paymentMetadata,
          },
        }
      );

      if (!response) {
        throw new ApiError('Failed to create payment - no response data');
      }

      if (response.status === 'succeeded') {
        // Capture payment details for success display
        setPaymentDetails({
          amount,
          currency,
          paymentId: response.id,
          paymentMethod: `${confirmationSummary.cardBrand?.toUpperCase()} ${confirmationSummary.cardLast4}`,
          date: new Date(),
        });

        if (onSuccess) {
          onSuccess();
        }

        if (returnUrl && returnUrl.trim()) {
          setTimeout(() => {
            try {
              window.location.assign(returnUrl);
            } catch (error) {
              console.error('Failed to redirect to return URL:', error);
              setDisplaySuccess(true);
            }
          }, 100);
        } else {
          setDisplaySuccess(true);
        }
      } else {
        // Throw error so CommonForm can handle it
        throw new Error(response.statusDisplayString ?? `Payment ${response.status}`);
      }

      setLoading(false);
    } catch (error) {
      setLoading(false);

      // Re-throw any error so CommonForm can handle it
      if (error instanceof ApiError) {
        // Preserve ApiError with validation errors if present
        throw error;
      } else if (error instanceof Error) {
        // Re-throw other Error instances
        throw error;
      } else {
        // Handle any other type of error
        throw new Error(
          typeof error === 'string'
            ? error
            : 'An unexpected error occurred during payment confirmation'
        );
      }
    }
  };

  // Payment details step
  return (
    <div className={styles.checkoutContainer}>
      {displaySuccess && paymentDetails ? (
        <PaymentSuccessDetails paymentDetails={paymentDetails} />
      ) : confirmationSummary ? (
        <div className={styles.summaryContainer}>
          <PaymentConfirmationSummary
            confirmationSummary={confirmationSummary}
            amount={amount}
            currency={currency}
            loading={loading}
            errorMessage={undefined} // CommonForm will handle error display
            showButtons={false} // Hide buttons since CommonForm will handle them
          />

          <CommonForm
            fields={[]}
            onSubmit={async () => {
              // Clear any existing error message before attempting confirmation
              setErrorMessage(undefined);

              await handleConfirm();
            }}
            onCancel={() => {
              setConfirmationSummary(undefined);
              setLoading(false);
              setErrorMessage(undefined);
            }}
            submitButtonText="Confirm Payment"
            loadingText="Processing..."
            isLoading={loading} //TODO: this is not working, the loading is not shown
            cancelButtonText="Back"
            onError={(error) => setErrorMessage(error)}
            customStyles={{
              buttonsContainer: styles.buttonGroup,
              submitButton: `${styles.button} ${styles.primary}`,
              cancelButton: `${styles.button} ${styles.secondary}`,
              errorMessage: styles.errorMessage,
            }}
          />
        </div>
      ) : (
        <div className={styles.paymentFormContainer}>
          <h2 className={styles.formTitle}>Payment Details</h2>
          <div className={styles.amountDisplay}>
            <span className={styles.amountLabel}>Amount to Pay:</span>
            <span className={styles.amountValue}>{formatAmount(amount, currency)}</span>
          </div>

          <CommonForm
            fields={[
              {
                name: 'nameOnCard',
                label: 'Name on Card',
                type: 'text',
                required: true,
                placeholder: 'Full name as shown on card',
                validation: (value) => {
                  const strValue = Array.isArray(value) ? value[0] : value || '';
                  if (!strValue.trim()) {
                    return 'Name on card is required';
                  }
                  return null;
                },
              },
              {
                name: 'email',
                label: 'Email (Optional)',
                type: 'email',
                required: false,
                placeholder: 'your.email@example.com',
                validation: (value) => {
                  const strValue = Array.isArray(value) ? value[0] : value || '';
                  if (strValue && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strValue)) {
                    return 'Please enter a valid email address';
                  }
                  return null;
                },
              },
            ]}
            customContent={
              <div className={styles.paymentElementContainer}>
                <PaymentElement options={{ wallets: { link: 'never' } }} />
              </div>
            }
            showCustomContentAboveFields={false}
            initialData={{
              nameOnCard: nameOnCard,
              email: email,
            }}
            onSubmit={handlePaymentSubmit}
            submitButtonText="Submit Payment"
            loadingText="Processing..."
            onError={(error) => setErrorMessage(error)}
            formValidation={(formData) => {
              const nameValue = Array.isArray(formData.nameOnCard)
                ? formData.nameOnCard[0]
                : formData.nameOnCard || '';
              if (!stripe || !elements) {
                return 'Payment system not ready. Please wait and try again.';
              }
              if (!nameValue.trim()) {
                return 'Name on card is required';
              }
              return null;
            }}
            customStyles={{
              form: styles.paymentForm,
            }}
          />

          {errorMessage && <DisplayMessage type="error" showText={errorMessage} />}
        </div>
      )}
    </div>
  );
}
