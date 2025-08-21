import { useState, useEffect } from 'react';
import CommonForm, { type FieldConfig } from '../../CommonForm/CommonForm';
import type { IAccountLocationDTO } from '../IAccountLocationDTO';
import styles from './UpdateAccountForm.module.css';

interface IAccountDTO {
  accountId: string;
  stripeAccountId: string;
  email: string;
  name: string;
  locations: Array<{
    systemSourceLocationId: string;
    name: string;
  }>;
}

interface IEditAccountProps {
  account: IAccountDTO;
  allLocationsForInstance: IAccountLocationDTO[];
  token: string;
  onSuccess: (status: string) => void;
  onError: (error: string) => void;
  onCancel: () => void;
  onAccountUpdated: () => void;
}

export default function UpdateAccountForm({
  account,
  allLocationsForInstance,
  token,
  onSuccess,
  onError,
  onCancel,
  onAccountUpdated,
}: IEditAccountProps) {
  const [formFields, setFormFields] = useState<FieldConfig[]>([]);
  const [initialData, setInitialData] = useState<Record<string, string | string[]>>({});

  useEffect(() => {
    // Create checkbox options from all locations
    const locationOptions = allLocationsForInstance.map((location) => ({
      value: location.systemSourceLocationId,
      label: location.name,
    }));

    // Create form field configuration
    const fields: FieldConfig[] = [
      {
        name: 'accountName',
        label: 'Account Name',
        type: 'text',
        required: true,
        placeholder: 'Enter account name',
        validation: (value: string | string[]) => {
          const name = value as string;
          if (!name || name.trim().length === 0) {
            return 'Account name is required';
          }
          if (name.trim().length < 2) {
            return 'Account name must be at least 2 characters long';
          }
          return null;
        },
      },
      {
        name: 'locations',
        label: 'Select Locations for this Account',
        type: 'checkbox',
        options: locationOptions,
        required: false,
      },
    ];

    // Pre-populate form with current account data
    const selectedLocationIds = account.locations.map(
      (loc: { systemSourceLocationId: string; name: string }) => loc.systemSourceLocationId
    );

    const initialFormData = {
      accountName: account.name,
      locations: selectedLocationIds,
    };

    setFormFields(fields);
    setInitialData(initialFormData);
  }, [allLocationsForInstance, account.locations, account.name]);

  const transformFormData = (formData: Record<string, string | string[]>) => {
    const selectedLocationIds = (formData.locations as string[]) || [];
    const accountName = formData.accountName as string;

    // Map selected location IDs to the format expected by the API
    const selectedLocations = allLocationsForInstance
      .filter((loc) => selectedLocationIds.includes(loc.systemSourceLocationId))
      .map((loc) => ({
        systemSourceLocationId: loc.systemSourceLocationId,
        name: loc.name,
      }));

    return {
      accountId: account.accountId,
      name: accountName,
      locations: selectedLocations,
    };
  };

  const handleSuccess = () => {
    // Close the edit modal
    onCancel();

    // Refresh the accounts list
    onAccountUpdated();

    onSuccess('Account updated successfully');
  };

  const formValidation = (formData: Record<string, string | string[]>) => {
    const selectedLocationIds = (formData.locations as string[]) || [];
    if (selectedLocationIds.length === 0) {
      return 'Please select at least one location';
    }
    return null;
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h4 className={styles.title}>Edit Account</h4>
      </div>

      <div className={styles.formWrapper}>
        <CommonForm
          fields={formFields}
          initialData={initialData}
          apiEndpoint="/api/Account/update-account"
          token={token}
          httpMethod="POST"
          transformData={transformFormData}
          onSuccess={handleSuccess}
          onError={onError}
          onCancel={onCancel}
          submitButtonText="Save Changes"
          cancelButtonText="Cancel"
          formValidation={formValidation}
        />
      </div>
    </div>
  );
}
