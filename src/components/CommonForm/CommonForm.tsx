import React, { useState, useRef } from 'react';
import type { FormEvent, ChangeEvent } from 'react';
import { fetchApi, ApiError } from '../../utils/ApiUtils';
import styles from './CommonForm.module.css';
import LoadingIcon from '../LoadingIcon/LoadingIcon';
import DisplayMessage from '../DisplayMessage/DisplayMessage';
import SearchableMultiselect from './SearchableMultiselect/SearchableMultiselect';

// Define ValidationError type for proper type checking
type ValidationError = { key: string; value: string };

// Define types for field configuration
export interface FieldConfig {
  name: string;
  label: string;
  type:
    | 'text'
    | 'email'
    | 'password'
    | 'number'
    | 'select'
    | 'multiselect'
    | 'checkbox'
    | 'displaytext';
  options?: { value: string; label: string; disabled?: boolean }[]; // For select, multiselect and checkbox fields
  required?: boolean;
  placeholder?: string;
  readOnly?: boolean;
  searchable?: boolean; // For multiselect - enables search functionality
  validation?: (value: string | string[]) => string | null; // Custom validation function
}

// Props for the CommonForm component
export interface CommonFormProps {
  fields: FieldConfig[];
  onSubmit?: (formData: Record<string, string | string[]>) => void | Promise<void>;
  onCancel?: () => void;
  submitButtonText?: string;
  cancelButtonText?: string;
  loadingText?: string; //alternative text for the submit button when the form is submitting and a loading icon is displayed
  initialData?: Record<string, string | string[]>;
  formValidation?: (formData: Record<string, string | string[]>) => string | null; // Form-level validation
  isLoading?: boolean; // External loading state

  // API endpoint props
  apiEndpoint?: string;
  token?: string;
  httpMethod?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  transformData?: (formData: Record<string, string | string[]>) => unknown;
  onSuccess?: (response: unknown) => void;
  onError?: (error: string) => void;

  // Custom content display
  customContent?: React.ReactNode;
  showCustomContentAboveFields?: boolean;

  // Custom styling
  customStyles?: {
    form?: string;
    buttonsContainer?: string;
    submitButton?: string;
    cancelButton?: string;
    errorMessage?: string;
  };
}

// Delimiter for splitting multiple form errors
const FORM_ERROR_DELIMITER = ' | ';

export default function CommonForm({
  fields,
  onSubmit,
  onCancel,
  submitButtonText = 'Submit',
  cancelButtonText = 'Cancel',
  loadingText = '',
  initialData,
  formValidation,
  isLoading: externalIsLoading,
  apiEndpoint,
  token,
  httpMethod = 'POST',
  transformData,
  onSuccess,
  onError,
  customContent,
  showCustomContentAboveFields = true,
  customStyles,
}: CommonFormProps) {
  const [formData, setFormData] = useState<Record<string, string | string[]>>(initialData ?? {});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>('');
  const [internalIsLoading, setInternalIsLoading] = useState(false);

  // Track if form has been initialized to prevent overwriting user data
  const isInitialized = useRef(false);

  // Use external loading state if provided, otherwise use internal state
  const isLoading = externalIsLoading !== undefined ? externalIsLoading : internalIsLoading;

  // Update form data when initial data changes, but preserve user input
  React.useEffect(() => {
    if (!isInitialized.current) {
      // First time initialization - use initialData as is
      setFormData(initialData ?? {});
      isInitialized.current = true;
    } else {
      // Subsequent updates - only add new fields from initialData, preserve existing user input
      setFormData((prev) => {
        const newData = { ...prev };

        // Only add fields that don't exist, are empty, or are displaytext fields (which should always update)
        Object.entries(initialData ?? {}).forEach(([key, value]) => {
          const field = fields.find((f) => f.name === key);
          const isDisplayText = field?.type === 'displaytext';
          const isEmpty =
            !(key in prev) ||
            prev[key] === '' ||
            (Array.isArray(prev[key]) && (prev[key] as string[]).length === 0);

          if (isDisplayText) {
            // Always update displaytext fields from initialData
            newData[key] = value;
          } else if (isEmpty) {
            // For other fields, only update if empty or new
            newData[key] = value;
          }
        });

        return newData;
      });
    }
  }, [initialData, fields]);

  // Field validation function
  const validateField = (fieldName: string, value: string | string[]) => {
    const field = fields.find((f) => f.name === fieldName);
    if (field?.validation) {
      const error = field.validation(value);
      setFieldErrors((prev) => ({
        ...prev,
        [fieldName]: error || '',
      }));
      return error;
    }
    return null;
  };

  // Form validation function
  const validateForm = (data: Record<string, string | string[]>) => {
    // If no fields, skip field validation
    if (fields.length === 0) {
      // Only run form-level validation
      let formValidationError = '';
      if (formValidation) {
        const error = formValidation(data);
        formValidationError = error || '';
        setFormError(formValidationError);
      }
      return !formValidationError;
    }

    // First validate all fields
    let hasFieldErrors = false;
    const newFieldErrors: Record<string, string> = {};

    for (const field of fields) {
      if (field.validation) {
        const value =
          data[field.name] ?? (field.type === 'checkbox' || field.type === 'multiselect' ? [] : '');
        const error = field.validation(value);
        if (error) {
          newFieldErrors[field.name] = error;
          hasFieldErrors = true;
        }
      }
    }
    setFieldErrors(newFieldErrors);

    // Then validate form level
    let formValidationError = '';
    if (formValidation && !hasFieldErrors) {
      const error = formValidation(data);
      formValidationError = error || '';
      setFormError(formValidationError);
    } else if (formValidation && hasFieldErrors) {
      // Clear form error if there are field errors
      setFormError('');
    }

    return !hasFieldErrors && !formValidationError;
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    validateField(name, value);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    validateField(name, value);
  };

  const handleCheckboxChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, checked } = e.target;

    setFormData((prev) => {
      const prevValues = (prev[name] as string[]) || [];
      const newValues = checked ? [...prevValues, value] : prevValues.filter((v) => v !== value);

      // Validate field immediately on change to update styling
      validateField(name, newValues);

      return {
        ...prev,
        [name]: newValues,
      };
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Read current form values from the DOM to ensure we have the latest state
    const formElement = e.currentTarget;
    const formDataFromDOM = new FormData(formElement);
    const currentFormData: Record<string, string | string[]> = {};

    // Convert FormData to our expected format
    for (const field of fields) {
      if (field.type === 'checkbox') {
        const values = formDataFromDOM.getAll(field.name) as string[];
        currentFormData[field.name] = values;
      } else if (field.type === 'multiselect') {
        // For multiselect, get the current values from state since FormData doesn't handle it well
        currentFormData[field.name] = (formData[field.name] as string[]) || [];
      } else if (field.type === 'displaytext') {
        // For displaytext, get the value from state since it's not a form input
        currentFormData[field.name] = (formData[field.name] as string) || '';
      } else {
        const value = formDataFromDOM.get(field.name) as string;
        currentFormData[field.name] = value || '';
      }
    }

    // Validate form before submission using current DOM values
    const isValid = validateForm(currentFormData);

    if (!isValid) {
      return;
    }

    setInternalIsLoading(true);
    setFormError('');

    try {
      // If API endpoint is provided, make API call
      if (apiEndpoint && token) {
        const dataToSend = transformData ? transformData(currentFormData) : currentFormData;

        const response = await fetchApi(apiEndpoint, token, {
          method: httpMethod,
          body: dataToSend,
        });

        onSuccess?.(response);

        // Reset form after successful submission
        setFormData(initialData || {});
        setFieldErrors({});
        setFormError('');
      } else if (onSubmit) {
        // Fallback to onSubmit callback for backward compatibility
        await onSubmit(currentFormData);
      }
    } catch (err) {
      if (err instanceof ApiError && err.validationErrors) {
        // Handle field-specific validation errors
        const fieldSpecificErrors: Record<string, string> = {};
        const unknownFieldErrors: string[] = [];

        err.validationErrors.forEach((error: ValidationError) => {
          const originalKey = error.key;
          const key = originalKey ? originalKey.toLowerCase() : '';

          const message = error.value;

          if (key && message) {
            // Find matching field ignoring case
            const matchingField = fields.find((f) => f.name.toLowerCase() === key);
            if (matchingField) {
              fieldSpecificErrors[matchingField.name] = message;
            } else {
              // This is a validation error for a field not in the current form
              unknownFieldErrors.push(`${originalKey}: ${message}`);
            }
          }
        });

        setFieldErrors(fieldSpecificErrors);

        // If there are validation errors for fields not in the form, show them as general form errors
        if (unknownFieldErrors.length > 0) {
          setFormError(`Validation errors: ${unknownFieldErrors.join(', ')}`);
        }
      } else {
        // Handle general business logic validation errors
        const errorMessage =
          err instanceof Error ? err.message : 'An error occurred during form submission';
        setFormError(errorMessage);
        onError?.(errorMessage);
      }
    } finally {
      setInternalIsLoading(false);
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    }
  };

  const getBorderStyle = (fieldName: string): string => {
    const errorMessage = fieldErrors[fieldName];
    const field = fields.find((f) => f.name === fieldName);
    const fieldValue =
      formData[fieldName] ??
      (field?.type === 'multiselect' || field?.type === 'checkbox' ? [] : '');

    const hasError = errorMessage && errorMessage.trim() !== '';

    if (hasError) {
      return '1px solid #dc3545';
    }

    if (field?.required) {
      let hasValue = false;

      if (field.type === 'checkbox' || field.type === 'multiselect') {
        hasValue = Array.isArray(fieldValue) && fieldValue.length > 0;
      } else {
        hasValue = typeof fieldValue === 'string' && fieldValue.trim() !== '';
      }

      return hasValue ? '1px solid #ccc' : '1px solid #dc3545';
    }

    return '1px solid #ccc';
  };

  return (
    <form onSubmit={handleSubmit} className={customStyles?.form || styles.commonForm} noValidate>
      {customContent && showCustomContentAboveFields && (
        <div className={styles.customContent}>{customContent}</div>
      )}
      {fields.map((field) => (
        <div key={field.name} className={styles.formField}>
          <label id={`${field.name}-label`} htmlFor={field.name} className={styles.formLabel}>
            {field.label}
          </label>
          {field.type === 'select' ? (
            <>
              <select
                id={field.name}
                name={field.name}
                value={(formData[field.name] as string) || ''}
                onChange={handleChange}
                onBlur={handleBlur}
                className={styles.formSelect}
                style={{ border: getBorderStyle(field.name) }}
                disabled={isLoading || field.readOnly}
                required={field.required}
              >
                <option value="">Select an option</option>
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {fieldErrors[field.name] && (
                <DisplayMessage type="error" showText={fieldErrors[field.name]} />
              )}
            </>
          ) : field.type === 'multiselect' ? (
            <>
              <SearchableMultiselect
                id={field.name}
                name={field.name}
                options={field.options || []}
                value={(formData[field.name] as string[]) || []}
                onChange={(selectedValues) => {
                  setFormData((prev) => ({ ...prev, [field.name]: selectedValues }));
                  validateField(field.name, selectedValues);
                }}
                placeholder={field.placeholder}
                searchable={field.searchable}
                disabled={isLoading || field.readOnly}
                required={field.required}
                borderStyle={getBorderStyle(field.name)}
                ariaLabel={field.label}
              />
              {fieldErrors[field.name] && (
                <DisplayMessage type="error" showText={fieldErrors[field.name]} />
              )}
            </>
          ) : field.type === 'checkbox' ? (
            <>
              <div className={styles.checkboxGroup}>
                {field.options?.map((option) => (
                  <div key={option.value} className={styles.checkboxItem}>
                    <input
                      type="checkbox"
                      id={`${field.name}-${option.value}`}
                      name={field.name}
                      value={option.value}
                      checked={((formData[field.name] as string[]) || []).includes(option.value)}
                      onChange={handleCheckboxChange}
                      disabled={isLoading || field.readOnly}
                    />
                    <label htmlFor={`${field.name}-${option.value}`}>{option.label}</label>
                  </div>
                ))}
              </div>
              {fieldErrors[field.name] && (
                <DisplayMessage type="error" showText={fieldErrors[field.name]} />
              )}
            </>
          ) : field.type === 'displaytext' ? (
            <>
              <div id={field.name} className={styles.displayText}>
                {(formData[field.name] as string) || ''}
              </div>
            </>
          ) : (
            <>
              <input
                id={field.name}
                name={field.name}
                type={field.type}
                value={(formData[field.name] as string) || ''}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={field.placeholder}
                className={styles.formInput}
                style={{ border: getBorderStyle(field.name) }}
                disabled={isLoading}
                readOnly={field.readOnly}
                required={field.required}
              />
              {fieldErrors[field.name] && (
                <DisplayMessage type="error" showText={fieldErrors[field.name]} />
              )}
            </>
          )}
        </div>
      ))}
      {customContent && !showCustomContentAboveFields && (
        <div className={styles.customContent}>{customContent}</div>
      )}
      {formError && (
        <div className={customStyles?.errorMessage || styles.formError}>
          {formError.includes(FORM_ERROR_DELIMITER) ? (
            formError
              .split(FORM_ERROR_DELIMITER)
              .map((error, index) => <DisplayMessage type="error" showText={error} key={index} />)
          ) : (
            <DisplayMessage type="error" showText={formError} />
          )}
        </div>
      )}
      <div className={customStyles?.buttonsContainer || styles.formButtons}>
        {onCancel && (
          <button
            type="button"
            onClick={handleCancel}
            className={
              customStyles?.cancelButton || `${styles.formButton} ${styles.formButtonCancel}`
            }
            disabled={isLoading}
          >
            {cancelButtonText}
          </button>
        )}
        <button
          type="submit"
          className={
            customStyles?.submitButton || `${styles.formButton} ${styles.formButtonSubmit}`
          }
          disabled={isLoading}
        >
          {isLoading ? (
            <span className={styles.buttonContent}>
              <LoadingIcon
                size={16}
                text={loadingText || submitButtonText}
                showText={true}
                variant="light"
                className={styles.buttonSpinner}
              />
            </span>
          ) : (
            submitButtonText
          )}
        </button>
      </div>
    </form>
  );
}
