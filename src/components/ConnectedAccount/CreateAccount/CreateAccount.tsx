import { useState, useMemo } from 'react';
import CommonForm, { type FieldConfig } from '../../CommonForm/CommonForm';
import { useToken } from '../../../hooks/useToken';
import type { IAccountLocationDTO } from '../IAccountLocationDTO';
import LoadingIcon from '../../LoadingIcon/LoadingIcon';
import DisplayMessage from '../../DisplayMessage/DisplayMessage';

interface CreateAccountProps {
  getToken: () => Promise<string>;
  systemSourceInstanceId: string;
  systemSourceInstanceName: string;
  allLocations: IAccountLocationDTO[];
  metadata?: Record<string, string>;
  onSuccess?: (accountId: string) => void;
  onError?: (error: string) => void;
}

interface CreateAccountRequest {
  email: string;
  accountName: string;
  systemSourceInstanceId: string;
  systemSourceInstanceName: string;
  locations: IAccountLocationDTO[];
  metadata?: Record<string, string>;
}

export default function CreateAccount({
  getToken,
  systemSourceInstanceId,
  systemSourceInstanceName,
  allLocations,
  metadata,
  onSuccess,
  onError,
}: CreateAccountProps) {
  const [formSubmitted, setFormSubmitted] = useState(false);

  const {
    token,
    isLoading,
    error: tokenError,
  } = useToken({
    getToken,
    onError: (error) => {
      onError?.(error);
    },
  });

  // Memoize form fields to prevent recreation on re-renders
  const formFields: FieldConfig[] = useMemo(
    () => [
      {
        name: 'instanceName',
        label: 'Instance Name',
        type: 'displaytext',
      },
      {
        name: 'locations',
        label: 'Locations',
        type: 'multiselect',
        required: true,
        placeholder: 'Select locations...',
        options: allLocations.map((location) => ({
          value: location.systemSourceLocationId,
          label: location.name,
        })),
        validation: (value) => {
          const selectedLocations = value as string[];
          if (!selectedLocations || selectedLocations.length === 0) {
            return 'At least one location must be selected.';
          }
          return null;
        },
      },
      {
        name: 'email',
        label: 'Email Address',
        type: 'email',
        required: true,
        placeholder: 'Enter email address',
        validation: (value) => {
          const email = value as string;
          if (!email.trim()) return 'Email is required.';
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            return 'Please enter a valid email address.';
          return null;
        },
      },
      {
        name: 'accountName',
        label: 'Account Name',
        type: 'text',
        required: true,
        placeholder: 'Enter account name',
        validation: (value) => {
          const name = value as string;
          if (!name.trim()) return 'Account name is required.';
          if (name.trim().length < 2) return 'Account name must be at least 2 characters.';
          return null;
        },
      },
    ],
    [allLocations]
  ); //only field here because it is the only not static field

  if (tokenError) {
    onError?.(tokenError);
    return <DisplayMessage type="error" showText={`Authentication Error: ${tokenError}`} />;
  }

  // Form-level validation
  const validateForm = (formData: Record<string, string | string[]>) => {
    const errors: string[] = [];

    if (!systemSourceInstanceId.trim()) {
      errors.push('Instance ID is required.');
    }

    if (!systemSourceInstanceName.trim()) {
      errors.push('Instance name is required.');
    }

    // Check if locations are available for this instance
    if (!allLocations || allLocations.length === 0) {
      errors.push('No locations are available for this instance.');
    } else {
      // Check if user has selected at least one location
      const selectedLocations = formData.locations as string[];
      if (!selectedLocations || selectedLocations.length === 0) {
        errors.push('At least one location must be selected.');
      }

      // Validate each available location has required properties
      for (let i = 0; i < allLocations.length; i++) {
        const location = allLocations[i];
        if (!location.systemSourceLocationId.trim()) {
          errors.push(`Location ${i + 1} ID is required.`);
        }
        if (!location.name.trim()) {
          errors.push(`Location ${i + 1} name is required.`);
        }
      }
    }

    return errors.length > 0 ? errors.join(' | ') : null;
  };

  // Transform form data for API call
  const transformData = (formData: Record<string, string | string[]>) => {
    const completeMetadata = {
      ...metadata,
      SystemSourceInstanceId: systemSourceInstanceId,
      SystemSourceInstanceName: systemSourceInstanceName,
      SourceSystem: 'KipuPayments',
    };

    // Map selected location IDs back to full location objects
    const selectedLocationIds = formData.locations as string[];
    const selectedLocations = allLocations.filter((location) =>
      selectedLocationIds.includes(location.systemSourceLocationId)
    );

    const requestBody: CreateAccountRequest = {
      email: formData.email as string,
      accountName: formData.accountName as string,
      systemSourceInstanceId,
      systemSourceInstanceName,
      locations: selectedLocations,
      metadata: completeMetadata,
    };

    return requestBody;
  };

  // Handle successful API response
  const handleSuccess = (response: unknown) => {
    if (response && typeof response === 'object' && 'accountId' in response) {
      setFormSubmitted(true);
      onSuccess?.(response.accountId as string);
    } else {
      throw new Error('Invalid response: missing account ID');
    }
  };

  if (!token) {
    onError?.('Error: Token not found');
    return <DisplayMessage type="error" showText="Error: Token not found" />;
  }

  if (isLoading) {
    return (
      <div style={{ padding: '1rem', textAlign: 'center' }}>
        <LoadingIcon />
      </div>
    );
  }

  if (formSubmitted) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <div
          style={{
            backgroundColor: '#d4edda',
            border: '1px solid #c3e6cb',
            borderRadius: '8px',
            padding: '2rem',
            maxWidth: '600px',
            margin: '0 auto',
          }}
        >
          <h3 style={{ margin: '0 0 1rem 0', color: '#155724' }}>Account Created Successfully!</h3>
          <p style={{ margin: 0, color: '#155724' }}>
            Your connected account has been created and configured.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '500px', margin: '0 auto', padding: '1rem' }}>
      <h3 style={{ marginBottom: '1.5rem', color: '#333', textAlign: 'center' }}>
        Create Connected Account
      </h3>

      {/* Form using CommonForm */}
      <CommonForm
        fields={formFields}
        apiEndpoint="/api/Account/create-connected-account"
        token={token}
        httpMethod="POST"
        transformData={transformData}
        formValidation={validateForm}
        onSuccess={handleSuccess}
        onError={onError}
        submitButtonText="Create Account"
        loadingText="Creating Account..."
        initialData={{
          instanceName: systemSourceInstanceName,
        }}
      />
    </div>
  );
}
