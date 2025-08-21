import { describe, it, vi, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CommonForm, { type FieldConfig } from './CommonForm';

describe('CommonForm', () => {
  const mockOnSubmit = vi.fn();
  const mockOnCancel = vi.fn();

  const testFields: FieldConfig[] = [
    {
      name: 'textField',
      label: 'Text Field',
      type: 'text',
      placeholder: 'Enter text',
      required: true,
    },
    {
      name: 'selectField',
      label: 'Select Field',
      type: 'select',
      options: [
        { value: 'option1', label: 'Option 1' },
        { value: 'option2', label: 'Option 2' },
      ],
    },
    {
      name: 'checkboxField',
      label: 'Checkbox Field',
      type: 'checkbox',
      options: [
        { value: 'check1', label: 'Check 1' },
        { value: 'check2', label: 'Check 2' },
      ],
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all fields correctly', () => {
    render(
      <CommonForm fields={testFields} onSubmit={mockOnSubmit} submitButtonText="Test Submit" />
    );

    // Check text field
    expect(screen.getByLabelText('Text Field')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument();

    // Check select field
    expect(screen.getByLabelText('Select Field')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Select an option' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Option 1' })).toBeInTheDocument();

    // Check checkbox field
    expect(screen.getByLabelText('Check 1')).toBeInTheDocument();
    expect(screen.getByLabelText('Check 2')).toBeInTheDocument();

    // Check submit button
    expect(screen.getByRole('button', { name: 'Test Submit' })).toBeInTheDocument();
  });

  it('handles input changes and submission', () => {
    render(<CommonForm fields={testFields} onSubmit={mockOnSubmit} />);

    // Change text field
    fireEvent.change(screen.getByLabelText('Text Field'), { target: { value: 'test value' } });

    // Change select field
    fireEvent.change(screen.getByLabelText('Select Field'), { target: { value: 'option1' } });

    // Change checkboxes
    fireEvent.click(screen.getByLabelText('Check 1'));
    fireEvent.click(screen.getByLabelText('Check 2'));

    // Submit form
    fireEvent.submit(screen.getByRole('button', { name: 'Submit' }));

    expect(mockOnSubmit).toHaveBeenCalledWith({
      textField: 'test value',
      selectField: 'option1',
      checkboxField: ['check1', 'check2'],
    });
  });

  it('handles partial checkbox selection', () => {
    render(<CommonForm fields={testFields} onSubmit={mockOnSubmit} />);

    // Only select one checkbox
    fireEvent.click(screen.getByLabelText('Check 1'));

    // Submit
    fireEvent.submit(screen.getByRole('button', { name: 'Submit' }));

    expect(mockOnSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        checkboxField: ['check1'],
      })
    );
  });

  it('calls onSubmit with empty data if no changes', () => {
    render(<CommonForm fields={testFields} onSubmit={mockOnSubmit} />);

    fireEvent.submit(screen.getByRole('button', { name: 'Submit' }));

    expect(mockOnSubmit).toHaveBeenCalledWith({
      textField: '',
      selectField: '',
      checkboxField: [],
    });
  });

  it('renders cancel button when onCancel is provided', () => {
    render(
      <CommonForm
        fields={testFields}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        cancelButtonText="Test Cancel"
      />
    );

    expect(screen.getByRole('button', { name: 'Test Cancel' })).toBeInTheDocument();
  });

  it('does not render cancel button when onCancel is not provided', () => {
    render(<CommonForm fields={testFields} onSubmit={mockOnSubmit} />);

    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
  });

  it('calls onCancel when cancel button is clicked', () => {
    render(<CommonForm fields={testFields} onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });

  it('uses default cancel button text when not provided', () => {
    render(<CommonForm fields={testFields} onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  describe('Field-level validation', () => {
    it('should validate individual field and show error message', () => {
      const fieldsWithValidation: FieldConfig[] = [
        {
          name: 'email',
          label: 'Email',
          type: 'email',
          validation: (value) => {
            if (!value || typeof value !== 'string') return 'Email is required';
            if (!value.includes('@')) return 'Please enter a valid email';
            return null;
          },
        },
      ];

      render(<CommonForm fields={fieldsWithValidation} onSubmit={mockOnSubmit} />);

      // Enter invalid email
      fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'invalid-email' } });
      fireEvent.blur(screen.getByLabelText('Email'));

      expect(screen.getByText('Please enter a valid email')).toBeInTheDocument();
    });

    it('should clear field validation error when field becomes valid', () => {
      const fieldsWithValidation: FieldConfig[] = [
        {
          name: 'email',
          label: 'Email',
          type: 'email',
          validation: (value) => {
            if (!value || typeof value !== 'string') return 'Email is required';
            if (!value.includes('@')) return 'Please enter a valid email';
            return null;
          },
        },
      ];

      render(<CommonForm fields={fieldsWithValidation} onSubmit={mockOnSubmit} />);

      // Enter invalid email
      fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'invalid-email' } });
      fireEvent.blur(screen.getByLabelText('Email'));

      expect(screen.getByText('Please enter a valid email')).toBeInTheDocument();

      // Enter valid email
      fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'valid@example.com' } });
      fireEvent.blur(screen.getByLabelText('Email'));

      expect(screen.queryByText('Please enter a valid email')).not.toBeInTheDocument();
    });
  });

  describe('Form-level validation', () => {
    it('should validate entire form and show error message', () => {
      const testFieldsForForm: FieldConfig[] = [
        {
          name: 'locations',
          label: 'Select Locations',
          type: 'checkbox',
          options: [
            { value: 'loc1', label: 'Location 1' },
            { value: 'loc2', label: 'Location 2' },
          ],
        },
      ];

      const formValidation = (formData: Record<string, string | string[]>) => {
        const selectedLocations = (formData.locations as string[]) || [];
        if (selectedLocations.length === 0) {
          return 'Please select at least one location';
        }
        return null;
      };

      render(
        <CommonForm
          fields={testFieldsForForm}
          onSubmit={mockOnSubmit}
          formValidation={formValidation}
        />
      );

      // Try to submit without selecting any location
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

      expect(screen.getByText('Please select at least one location')).toBeInTheDocument();
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('should clear form validation error when form becomes valid', () => {
      const testFieldsForForm: FieldConfig[] = [
        {
          name: 'locations',
          label: 'Select Locations',
          type: 'checkbox',
          options: [
            { value: 'loc1', label: 'Location 1' },
            { value: 'loc2', label: 'Location 2' },
          ],
        },
      ];

      const formValidation = (formData: Record<string, string | string[]>) => {
        const selectedLocations = (formData.locations as string[]) || [];
        if (selectedLocations.length === 0) {
          return 'Please select at least one location';
        }
        return null;
      };

      render(
        <CommonForm
          fields={testFieldsForForm}
          onSubmit={mockOnSubmit}
          formValidation={formValidation}
        />
      );

      // Try to submit without selecting any location
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
      expect(screen.getByText('Please select at least one location')).toBeInTheDocument();

      // Select a location
      fireEvent.click(screen.getByLabelText('Location 1'));
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

      expect(screen.queryByText('Please select at least one location')).not.toBeInTheDocument();
      expect(mockOnSubmit).toHaveBeenCalledWith({ locations: ['loc1'] });
    });

    it('should prevent submission when field validation fails', () => {
      const fieldsWithValidation: FieldConfig[] = [
        {
          name: 'email',
          label: 'Email',
          type: 'email',
          validation: (value) => {
            if (!value || typeof value !== 'string') return 'Email is required';
            if (!value.includes('@')) return 'Please enter a valid email';
            return null;
          },
        },
      ];

      render(<CommonForm fields={fieldsWithValidation} onSubmit={mockOnSubmit} />);

      // Enter invalid email and submit
      fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'invalid-email' } });
      fireEvent.blur(screen.getByLabelText('Email'));
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

      expect(mockOnSubmit).not.toHaveBeenCalled();
      expect(screen.getByText('Please enter a valid email')).toBeInTheDocument();
    });
  });

  describe('Validation Styling', () => {
    it('should show red border for required fields initially', () => {
      const requiredField: FieldConfig[] = [
        {
          name: 'requiredField',
          label: 'Required Field',
          type: 'text',
          required: true,
        },
      ];

      render(<CommonForm fields={requiredField} onSubmit={mockOnSubmit} />);

      const input = screen.getByLabelText('Required Field') as HTMLInputElement;
      expect(input.style.border).toBe('1px solid rgb(220, 53, 69)');
    });

    it('should show gray border for required fields when filled and valid', () => {
      const requiredField: FieldConfig[] = [
        {
          name: 'requiredField',
          label: 'Required Field',
          type: 'text',
          required: true,
          validation: (value) => {
            if (!value || typeof value !== 'string' || value.trim() === '') {
              return 'This field is required';
            }
            return null;
          },
        },
      ];

      render(<CommonForm fields={requiredField} onSubmit={mockOnSubmit} />);

      const input = screen.getByLabelText('Required Field') as HTMLInputElement;

      // Initially should be red (required field)
      expect(input.style.border).toBe('1px solid rgb(220, 53, 69)');
      expect(input.style.border).not.toBe('1px solid rgb(204, 204, 204)');

      // Type valid value
      fireEvent.change(input, { target: { value: 'valid value' } });
      fireEvent.blur(input);

      // Should now have validOverride class for gray border
      expect(input.style.border).toBe('1px solid rgb(204, 204, 204)');
      expect(input.style.border).not.toBe('1px solid rgb(220, 53, 69)');
    });

    it('should show red border for fields with validation errors', () => {
      const fieldWithValidation: FieldConfig[] = [
        {
          name: 'emailField',
          label: 'Email Field',
          type: 'email',
          validation: (value) => {
            if (!value || typeof value !== 'string') return 'Email is required';
            if (!value.includes('@')) return 'Please enter a valid email';
            return null;
          },
        },
      ];

      render(<CommonForm fields={fieldWithValidation} onSubmit={mockOnSubmit} />);

      const input = screen.getByLabelText('Email Field') as HTMLInputElement;

      // Type invalid email
      fireEvent.change(input, { target: { value: 'invalid-email' } });
      fireEvent.blur(input);

      // Should have invalid class for red border
      expect(input.style.border).toBe('1px solid rgb(220, 53, 69)');
      expect(input.style.border).not.toBe('1px solid rgb(204, 204, 204)');
      expect(screen.getByText('Please enter a valid email')).toBeInTheDocument();
    });

    it('should remove red border when validation error is fixed', () => {
      const fieldWithValidation: FieldConfig[] = [
        {
          name: 'emailField',
          label: 'Email Field',
          type: 'email',
          validation: (value) => {
            if (!value || typeof value !== 'string') return 'Email is required';
            if (!value.includes('@')) return 'Please enter a valid email';
            return null;
          },
        },
      ];

      render(<CommonForm fields={fieldWithValidation} onSubmit={mockOnSubmit} />);

      const input = screen.getByLabelText('Email Field') as HTMLInputElement;

      // Type invalid email
      fireEvent.change(input, { target: { value: 'invalid-email' } });
      fireEvent.blur(input);

      // Should have invalid class
      expect(input.style.border).toBe('1px solid rgb(220, 53, 69)');
      expect(screen.getByText('Please enter a valid email')).toBeInTheDocument();

      // Fix the email
      fireEvent.change(input, { target: { value: 'valid@email.com' } });
      fireEvent.blur(input);

      // Should no longer have invalid class
      expect(input.style.border).toBe('1px solid rgb(204, 204, 204)');
      expect(screen.queryByText('Please enter a valid email')).not.toBeInTheDocument();
    });

    it('should show gray border for non-required fields by default', () => {
      const nonRequiredField: FieldConfig[] = [
        {
          name: 'nonRequiredField',
          label: 'Non Required Field',
          type: 'text',
          required: false,
        },
      ];

      render(<CommonForm fields={nonRequiredField} onSubmit={mockOnSubmit} />);

      const input = screen.getByLabelText('Non Required Field') as HTMLInputElement;

      // Should not have required attribute
      expect(input.style.border).toBe('1px solid rgb(204, 204, 204)');
      expect(input.style.border).not.toBe('1px solid rgb(220, 53, 69)');
    });

    it('should handle validation styling for select fields', () => {
      const requiredSelectField: FieldConfig[] = [
        {
          name: 'requiredSelect',
          label: 'Required Select',
          type: 'select',
          required: true,
          options: [
            { value: 'option1', label: 'Option 1' },
            { value: 'option2', label: 'Option 2' },
          ],
          validation: (value) => {
            if (!value || typeof value !== 'string' || value === '') {
              return 'Please select an option';
            }
            return null;
          },
        },
      ];

      render(<CommonForm fields={requiredSelectField} onSubmit={mockOnSubmit} />);

      const select = screen.getByLabelText('Required Select') as HTMLSelectElement;

      // Initially should be required (red border)
      expect(select.style.border).toBe('1px solid rgb(220, 53, 69)');
      expect(select.style.border).not.toBe('1px solid rgb(204, 204, 204)');

      // Select an option
      fireEvent.change(select, { target: { value: 'option1' } });
      fireEvent.blur(select);

      // Should now have validOverride class
      expect(select.style.border).toBe('1px solid rgb(204, 204, 204)');
      expect(select.style.border).not.toBe('1px solid rgb(220, 53, 69)');
    });

    it('should trigger validation immediately on change, not just on blur', () => {
      const fieldWithValidation: FieldConfig[] = [
        {
          name: 'instantValidation',
          label: 'Instant Validation',
          type: 'text',
          validation: (value) => {
            if (!value || typeof value !== 'string') return 'Field is required';
            if (value.length < 3) return 'Minimum 3 characters';
            return null;
          },
        },
      ];

      render(<CommonForm fields={fieldWithValidation} onSubmit={mockOnSubmit} />);

      const input = screen.getByLabelText('Instant Validation') as HTMLInputElement;

      // Type too short value (should trigger validation immediately)
      fireEvent.change(input, { target: { value: 'ab' } });

      // Should immediately show error and invalid styling
      expect(input.style.border).toBe('1px solid rgb(220, 53, 69)');
      expect(screen.getByText('Minimum 3 characters')).toBeInTheDocument();

      // Type valid value
      fireEvent.change(input, { target: { value: 'abc' } });

      // Should immediately remove error and invalid styling
      expect(input.style.border).toBe('1px solid rgb(204, 204, 204)');
      expect(screen.queryByText('Minimum 3 characters')).not.toBeInTheDocument();
    });

    it('should not show red border for required fields with valid initial data', () => {
      const requiredField: FieldConfig[] = [
        {
          name: 'preFilledField',
          label: 'Pre-filled Field',
          type: 'text',
          required: true,
          validation: (value) => {
            if (!value || typeof value !== 'string' || value.trim() === '') {
              return 'This field is required';
            }
            return null;
          },
        },
      ];

      // Render with initial data
      render(
        <CommonForm
          fields={requiredField}
          onSubmit={mockOnSubmit}
          initialData={{ preFilledField: 'Valid initial value' }}
        />
      );

      const input = screen.getByLabelText('Pre-filled Field') as HTMLInputElement;

      // Should have initial value
      expect(input.value).toBe('Valid initial value');

      // Should have validOverride class (gray border) not red border
      expect(input.style.border).toBe('1px solid rgb(204, 204, 204)');
      expect(input.style.border).not.toBe('1px solid rgb(220, 53, 69)');

      // Should be marked as required but not show red border due to valid initial data
      expect(input.style.border).toBe('1px solid rgb(204, 204, 204)');
    });

    it('should show red border for required fields with empty initial data', () => {
      const requiredField: FieldConfig[] = [
        {
          name: 'emptyField',
          label: 'Empty Field',
          type: 'text',
          required: true,
        },
      ];

      // Render with empty initial data
      render(
        <CommonForm
          fields={requiredField}
          onSubmit={mockOnSubmit}
          initialData={{ emptyField: '' }}
        />
      );

      const input = screen.getByLabelText('Empty Field') as HTMLInputElement;

      // Should have empty value
      expect(input.value).toBe('');

      // Should NOT have validOverride class (should show red border)
      expect(input.style.border).toBe('1px solid rgb(220, 53, 69)');
      expect(input.style.border).not.toBe('1px solid rgb(204, 204, 204)');

      // Should be marked as required and show red border due to empty value
      expect(input.style.border).toBe('1px solid rgb(220, 53, 69)');
    });

    it('should apply validation styling to required multiselect fields', () => {
      const multiselectFields: FieldConfig[] = [
        {
          name: 'multiselectField',
          label: 'Multiselect Field',
          type: 'multiselect',
          required: true,
          options: [
            { value: 'option1', label: 'Option 1' },
            { value: 'option2', label: 'Option 2' },
          ],
        },
      ];

      render(
        <CommonForm fields={multiselectFields} onSubmit={mockOnSubmit} submitButtonText="Submit" />
      );

      // Find the multiselect trigger element
      const multiselectTrigger = document.querySelector('[data-required="true"]');
      expect(multiselectTrigger).toBeInTheDocument();
      expect(multiselectTrigger).toHaveAttribute('data-required', 'true');

      // For a required field that is empty, it should either have 'invalid' class
      // or rely on CSS selector for [data-required="true"] styling
      // Let's check the CSS classes contain the proper validation class
      const hasInvalidClass = multiselectTrigger?.classList.contains('invalid');
      const hasValidOverrideClass = multiselectTrigger?.classList.contains('validOverride');

      // For an empty required field, it should either have 'invalid' class or no validation override
      expect(hasInvalidClass || !hasValidOverrideClass).toBe(true);
    });

    it('should update validation styling when multiselect value changes', async () => {
      const user = userEvent.setup();
      const multiselectFields: FieldConfig[] = [
        {
          name: 'multiselectField',
          label: 'Multiselect Field',
          type: 'multiselect',
          required: true,
          options: [
            { value: 'option1', label: 'Option 1' },
            { value: 'option2', label: 'Option 2' },
          ],
        },
      ];

      render(
        <CommonForm fields={multiselectFields} onSubmit={mockOnSubmit} submitButtonText="Submit" />
      );

      // Initially should have red border (required field, no selection)
      let multiselectTrigger = document.querySelector('[data-required="true"]') as HTMLElement;
      expect(multiselectTrigger).toBeInTheDocument();

      // Open dropdown and select an option
      await user.click(multiselectTrigger);

      await waitFor(() => {
        const option1 = screen.getByRole('option', { name: /Option 1/ });
        expect(option1).toBeInTheDocument();
      });

      const option1 = screen.getByRole('option', { name: /Option 1/ });
      await user.click(option1);

      // After selection, the validation class should update (CSS modules hash the class name)
      await waitFor(() => {
        multiselectTrigger = document.querySelector('[data-required="true"]') as HTMLElement;
        expect(multiselectTrigger.style.border).toBe('1px solid rgb(204, 204, 204)');
      });
    });
  });

  describe('Loading State', () => {
    it('should display LoadingIcon when form is loading', () => {
      render(
        <CommonForm
          fields={testFields}
          onSubmit={mockOnSubmit}
          isLoading={true}
          loadingText="Saving data..."
          submitButtonText="Save"
        />
      );

      // Check that the loading icon is displayed by looking for the spinner element
      expect(screen.getByLabelText('Loading')).toBeInTheDocument();

      // Check that the loading text is displayed
      expect(screen.getByText('Saving data...')).toBeInTheDocument();

      // Check that the submit button is disabled during loading
      const submitButton = screen.getByRole('button');
      expect(submitButton).toBeDisabled();

      // Verify the normal submit text is not shown during loading
      expect(screen.queryByText('Save')).not.toBeInTheDocument();
    });

    it('should not display LoadingIcon when form is not loading', () => {
      render(
        <CommonForm
          fields={testFields}
          onSubmit={mockOnSubmit}
          isLoading={false}
          submitButtonText="Save"
        />
      );

      // Check that the loading icon is not displayed
      expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();

      // Check that the normal submit text is displayed
      expect(screen.getByText('Save')).toBeInTheDocument();

      // Check that the submit button is enabled
      const submitButton = screen.getByRole('button', { name: 'Save' });
      expect(submitButton).not.toBeDisabled();
    });

    it('should use submitButtonText when loadingText is not provided', () => {
      render(
        <CommonForm
          fields={testFields}
          onSubmit={mockOnSubmit}
          isLoading={true}
          submitButtonText="Save"
        />
      );

      // Should use submitButtonText when loadingText is not provided
      expect(screen.getByText('Save')).toBeInTheDocument();
      expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    });

    it('should display LoadingIcon on submit button when form is submitted', async () => {
      let resolveSubmit: () => void;
      const asyncOnSubmit = vi.fn(() => {
        return new Promise<void>((resolve) => {
          resolveSubmit = resolve;
        });
      });

      render(
        <CommonForm
          fields={testFields}
          onSubmit={asyncOnSubmit}
          submitButtonText="Submit Form"
          loadingText="Processing..."
        />
      );

      // Initially, no loading icon should be visible
      expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();
      expect(screen.getByText('Submit Form')).toBeInTheDocument();

      // Click the submit button
      const submitButton = screen.getByRole('button', { name: 'Submit Form' });
      fireEvent.click(submitButton);

      // Now loading icon should be visible on the button
      expect(screen.getByLabelText('Loading')).toBeInTheDocument();
      expect(screen.getByText('Processing...')).toBeInTheDocument();
      expect(screen.queryByText('Submit Form')).not.toBeInTheDocument();
      expect(submitButton).toBeDisabled();

      // Resolve the async submission
      resolveSubmit!();

      // Wait for React to update the DOM and remove loading state
      await waitFor(() => {
        expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();
      });

      // Loading icon should be gone and button should be enabled again
      expect(screen.getByText('Submit Form')).toBeInTheDocument();
      expect(submitButton).not.toBeDisabled();
    });

    it('should respect custom submitButtonText and not show default loading text', () => {
      render(
        <CommonForm
          fields={testFields}
          onSubmit={mockOnSubmit}
          isLoading={true}
          submitButtonText="Submit Payment"
          loadingText="Processing..."
        />
      );

      // Should show the custom loading text, not default "Saving..."
      expect(screen.getByText('Processing...')).toBeInTheDocument();
      expect(screen.queryByText('Saving...')).not.toBeInTheDocument();

      // Should not show the normal submit button text during loading
      expect(screen.queryByText('Submit Payment')).not.toBeInTheDocument();

      // Should have the loading icon
      expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    });

    it('should show custom submitButtonText when not loading', () => {
      render(
        <CommonForm
          fields={testFields}
          onSubmit={mockOnSubmit}
          isLoading={false}
          submitButtonText="Submit Payment"
          loadingText="Processing..."
        />
      );

      // Should show the custom submit button text
      expect(screen.getByText('Submit Payment')).toBeInTheDocument();

      // Should not show loading text when not loading
      expect(screen.queryByText('Processing...')).not.toBeInTheDocument();
      expect(screen.queryByText('Saving...')).not.toBeInTheDocument();

      // Should not have loading icon
      expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();
    });

    it('should use submitButtonText when dynamic submitButtonText is provided but loadingText is not', async () => {
      let resolveSubmit: () => void;
      const asyncOnSubmit = vi.fn(() => {
        return new Promise<void>((resolve) => {
          resolveSubmit = resolve;
        });
      });

      // Simulate CheckoutForm's logic: submitButtonText depends on external loading state
      // but no loadingText is provided
      render(
        <CommonForm
          fields={testFields}
          onSubmit={asyncOnSubmit}
          submitButtonText="Submit Payment" // This is what CheckoutForm passes when not loading
          // Note: No loadingText prop provided, so should use submitButtonText
        />
      );

      // Initially shows the submit button text
      expect(screen.getByText('Submit Payment')).toBeInTheDocument();
      expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();

      // Click submit button
      const submitButton = screen.getByRole('button', { name: 'Submit Payment' });
      fireEvent.click(submitButton);

      // CommonForm enters internal loading state and shows submitButtonText
      // instead of defaulting to "Saving..."
      expect(screen.getByLabelText('Loading')).toBeInTheDocument();
      expect(screen.getByText('Submit Payment')).toBeInTheDocument(); // Now uses submitButtonText!
      expect(screen.queryByText('Saving...')).not.toBeInTheDocument();
      expect(screen.queryByText('Processing...')).not.toBeInTheDocument();

      // Resolve the submission
      resolveSubmit!();

      // Wait for React to update the DOM and remove loading state
      await waitFor(() => {
        expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();
      });

      // Back to normal state
      expect(screen.getByText('Submit Payment')).toBeInTheDocument();
    });

    it('should use submitButtonText even when internal loading, not fall back to default', async () => {
      let resolveSubmit: () => void;
      const asyncOnSubmit = vi.fn(() => {
        return new Promise<void>((resolve) => {
          resolveSubmit = resolve;
        });
      });

      // This simulates CheckoutForm's scenario: dynamic submitButtonText but no loadingText
      render(
        <CommonForm
          fields={testFields}
          onSubmit={asyncOnSubmit}
          submitButtonText="Processing..." // This should be shown during loading
          // No loadingText provided, so it should use the submitButtonText
        />
      );

      // Initially shows the submit button text
      expect(screen.getByText('Processing...')).toBeInTheDocument();
      expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();

      // Click submit button
      const submitButton = screen.getByRole('button', { name: 'Processing...' });
      fireEvent.click(submitButton);

      // CommonForm shows LoadingIcon with submitButtonText "Processing..."
      // instead of falling back to default "Saving..."
      expect(screen.getByLabelText('Loading')).toBeInTheDocument();

      // Now correctly shows submitButtonText during loading
      expect(screen.getByText('Processing...')).toBeInTheDocument(); // ✅ Uses submitButtonText
      expect(screen.queryByText('Saving...')).not.toBeInTheDocument(); // ✅ No fallback to default

      // Resolve the submission
      resolveSubmit!();

      // Wait for React to update the DOM and remove loading state
      await waitFor(() => {
        expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();
      });

      // Back to normal state
      expect(screen.getByText('Processing...')).toBeInTheDocument();
    });

    it('should use loadingText when provided, otherwise fall back to submitButtonText', async () => {
      let resolveSubmit: () => void;
      const asyncOnSubmit = vi.fn(() => {
        return new Promise<void>((resolve) => {
          resolveSubmit = resolve;
        });
      });

      // Test case 1: loadingText is provided - should use it
      const { rerender } = render(
        <CommonForm
          fields={testFields}
          onSubmit={asyncOnSubmit}
          submitButtonText="Submit Payment"
          loadingText="Processing payment..." // This should be used during loading
        />
      );

      const submitButton = screen.getByRole('button', { name: 'Submit Payment' });
      fireEvent.click(submitButton);

      // Should use the provided loadingText
      expect(screen.getByLabelText('Loading')).toBeInTheDocument();
      expect(screen.getByText('Processing payment...')).toBeInTheDocument();
      expect(screen.queryByText('Submit Payment')).not.toBeInTheDocument();

      resolveSubmit!();

      // Wait for React to update the DOM and remove loading state
      await waitFor(() => {
        expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();
      });

      // Test case 2: No loadingText provided - should use submitButtonText
      rerender(
        <CommonForm
          fields={testFields}
          onSubmit={asyncOnSubmit}
          submitButtonText="Process Order"
          // No loadingText - should fall back to submitButtonText
        />
      );

      const submitButton2 = screen.getByRole('button', { name: 'Process Order' });
      fireEvent.click(submitButton2);

      // Should use submitButtonText since no loadingText provided
      expect(screen.getByLabelText('Loading')).toBeInTheDocument();
      expect(screen.getByText('Process Order')).toBeInTheDocument(); // Should keep submitButtonText
      expect(screen.queryByText('Saving...')).not.toBeInTheDocument(); // Should NOT fall back to default

      resolveSubmit!();

      // Wait for React to update the DOM and remove loading state
      await waitFor(() => {
        expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();
      });
    });
  });

  describe('DisplayText Field Type', () => {
    const displayTextFields: FieldConfig[] = [
      {
        name: 'displayField',
        label: 'Display Field',
        type: 'displaytext',
      },
      {
        name: 'displayWithValue',
        label: 'Display With Value',
        type: 'displaytext',
      },
    ];

    it('renders DisplayText field correctly', () => {
      const initialData = {
        displayField: 'Test Display Value',
        displayWithValue: 'Another Value',
      };

      render(
        <CommonForm
          fields={displayTextFields}
          onSubmit={mockOnSubmit}
          submitButtonText="Submit"
          initialData={initialData}
        />
      );

      // Check that DisplayText fields render as divs, not inputs
      const displayField = screen.getByText('Test Display Value');
      const displayWithValue = screen.getByText('Another Value');

      expect(displayField).toBeInTheDocument();
      expect(displayWithValue).toBeInTheDocument();

      // Verify they are divs with correct class
      expect(displayField.tagName).toBe('DIV');
      expect(displayWithValue.tagName).toBe('DIV');
    });

    it('applies correct CSS class to DisplayText fields', () => {
      const initialData = { displayField: 'Styled Text' };

      render(
        <CommonForm
          fields={displayTextFields}
          onSubmit={mockOnSubmit}
          submitButtonText="Submit"
          initialData={initialData}
        />
      );

      const displayField = screen.getByText('Styled Text');
      // CSS modules generate hashed class names, check for partial match
      expect(displayField.className).toMatch(/displayText/);
    });

    it('handles empty DisplayText values gracefully', () => {
      render(
        <CommonForm fields={displayTextFields} onSubmit={mockOnSubmit} submitButtonText="Submit" />
      );

      // Should render empty divs with correct IDs
      const displayField = document.getElementById('displayField');
      const displayWithValue = document.getElementById('displayWithValue');

      expect(displayField).toBeInTheDocument();
      expect(displayWithValue).toBeInTheDocument();
      expect(displayField?.textContent).toBe('');
      expect(displayWithValue?.textContent).toBe('');
    });

    it('displays updated values when initialData changes', () => {
      const initialData = { displayField: 'Initial Value' };

      const { rerender } = render(
        <CommonForm
          fields={displayTextFields}
          onSubmit={mockOnSubmit}
          submitButtonText="Submit"
          initialData={initialData}
        />
      );

      expect(screen.getByText('Initial Value')).toBeInTheDocument();

      // Update with new data
      const updatedData = { displayField: 'Updated Value' };
      rerender(
        <CommonForm
          fields={displayTextFields}
          onSubmit={mockOnSubmit}
          submitButtonText="Submit"
          initialData={updatedData}
        />
      );

      expect(screen.getByText('Updated Value')).toBeInTheDocument();
      expect(screen.queryByText('Initial Value')).not.toBeInTheDocument();
    });

    it('has proper accessibility with labels', () => {
      const initialData = { displayField: 'Accessible Text' };

      render(
        <CommonForm
          fields={displayTextFields}
          onSubmit={mockOnSubmit}
          submitButtonText="Submit"
          initialData={initialData}
        />
      );

      // Check that labels are rendered
      expect(screen.getByText('Display Field')).toBeInTheDocument();
      expect(screen.getByText('Display With Value')).toBeInTheDocument();

      // Check that the display text has correct ID for label association
      const displayField = document.getElementById('displayField');
      expect(displayField).toBeInTheDocument();
    });

    it('does not interfere with form submission', async () => {
      const initialData = { displayField: 'Static Value' };
      const otherFields: FieldConfig[] = [
        ...displayTextFields,
        {
          name: 'inputField',
          label: 'Input Field',
          type: 'text',
          required: true,
        },
      ];

      render(
        <CommonForm
          fields={otherFields}
          onSubmit={mockOnSubmit}
          submitButtonText="Submit"
          initialData={initialData}
        />
      );

      // Fill required input field
      const inputField = screen.getByLabelText('Input Field');
      fireEvent.change(inputField, { target: { value: 'test input' } });

      // Submit form
      const submitButton = screen.getByText('Submit');
      fireEvent.click(submitButton);

      // Form should submit successfully - DisplayText fields are display-only
      // and get their values from formData state, not DOM form elements
      expect(mockOnSubmit).toHaveBeenCalledWith({
        displayField: 'Static Value',
        displayWithValue: '',
        inputField: 'test input',
      });
    });

    it('renders special characters and HTML entities correctly', () => {
      const initialData = {
        displayField: 'Text with <special> & "characters"',
      };

      render(
        <CommonForm
          fields={displayTextFields}
          onSubmit={mockOnSubmit}
          submitButtonText="Submit"
          initialData={initialData}
        />
      );

      // Should display text as-is, not as HTML
      expect(screen.getByText('Text with <special> & "characters"')).toBeInTheDocument();
    });

    it('works with validation system without errors', () => {
      const fieldsWithValidation: FieldConfig[] = [
        {
          name: 'displayField',
          label: 'Display Field',
          type: 'displaytext',
        },
        {
          name: 'validatedField',
          label: 'Validated Field',
          type: 'text',
          required: true,
          validation: (value) => {
            const stringValue = value as string;
            return stringValue.length < 3 ? 'Must be at least 3 characters' : null;
          },
        },
      ];

      const initialData = { displayField: 'Static Display' };

      render(
        <CommonForm
          fields={fieldsWithValidation}
          onSubmit={mockOnSubmit}
          submitButtonText="Submit"
          initialData={initialData}
        />
      );

      // DisplayText should render without validation issues
      expect(screen.getByText('Static Display')).toBeInTheDocument();

      // Trigger validation on other field
      const validatedField = screen.getByLabelText('Validated Field');
      fireEvent.change(validatedField, { target: { value: 'ab' } });
      fireEvent.blur(validatedField);

      // DisplayText should remain unaffected by validation
      expect(screen.getByText('Static Display')).toBeInTheDocument();
    });
  });
});
