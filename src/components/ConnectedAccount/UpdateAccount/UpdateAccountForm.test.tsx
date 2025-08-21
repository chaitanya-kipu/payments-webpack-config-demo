import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import UpdateAccountForm from './UpdateAccountForm';
import type { IAccountLocationDTO } from '../IAccountLocationDTO';

// Mock the API utilities
vi.mock('../../../utils/ApiUtils', () => ({
  fetchApi: vi.fn(),
  ApiError: class ApiError extends Error {
    constructor(message: string) {
      super(message);
      this.name = 'ApiError';
    }
  },
}));

// Mock account data
const mockAccount = {
  accountId: '550e8400-e29b-41d4-a716-446655440000',
  stripeAccountId: 'acct_123',
  email: 'test@example.com',
  name: 'Test Account',
  locations: [
    { systemSourceLocationId: 'loc1', name: 'Location 1' },
    { systemSourceLocationId: 'loc3', name: 'Location 3' },
  ],
};

// Mock all available locations for the instance
const mockAllLocations: IAccountLocationDTO[] = [
  { systemSourceLocationId: 'loc1', name: 'Location 1' },
  { systemSourceLocationId: 'loc2', name: 'Location 2' },
  { systemSourceLocationId: 'loc3', name: 'Location 3' },
  { systemSourceLocationId: 'loc4', name: 'Location 4' },
];

describe('EditAccount', () => {
  const mockOnSuccess = vi.fn();
  const mockOnError = vi.fn();
  const mockOnCancel = vi.fn();
  const mockOnAccountUpdated = vi.fn();
  const mockToken = 'mock-token';

  beforeEach(async () => {
    vi.clearAllMocks();
    // Reset the mock fetchApi
    const { fetchApi } = vi.mocked(await import('../../../utils/ApiUtils'));
    fetchApi.mockResolvedValue({});
  });

  it('should render the component with form title', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    expect(screen.getByText('Edit Account')).toBeInTheDocument();
  });

  it('should display account name field with current value', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    const accountNameField = screen.getByLabelText('Account Name') as HTMLInputElement;
    expect(accountNameField).toBeInTheDocument();
    expect(accountNameField.value).toBe('Test Account');
  });

  it('should display all available locations as checkboxes', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    expect(screen.getByLabelText('Location 1')).toBeInTheDocument();
    expect(screen.getByLabelText('Location 2')).toBeInTheDocument();
    expect(screen.getByLabelText('Location 3')).toBeInTheDocument();
    expect(screen.getByLabelText('Location 4')).toBeInTheDocument();
  });

  it('should pre-select locations that are currently assigned to the account', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    const location1Checkbox = screen.getByLabelText('Location 1') as HTMLInputElement;
    const location3Checkbox = screen.getByLabelText('Location 3') as HTMLInputElement;

    expect(location1Checkbox.checked).toBe(true);
    expect(location3Checkbox.checked).toBe(true);
  });

  it('should not pre-select locations that are not assigned to the account', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    const location2Checkbox = screen.getByLabelText('Location 2') as HTMLInputElement;
    const location4Checkbox = screen.getByLabelText('Location 4') as HTMLInputElement;

    expect(location2Checkbox.checked).toBe(false);
    expect(location4Checkbox.checked).toBe(false);
  });

  it('should allow toggling location selection', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    const location2Checkbox = screen.getByLabelText('Location 2') as HTMLInputElement;
    const location1Checkbox = screen.getByLabelText('Location 1') as HTMLInputElement;

    // Initially location 2 should be unchecked, location 1 should be checked
    expect(location2Checkbox.checked).toBe(false);
    expect(location1Checkbox.checked).toBe(true);

    // Click to select location 2
    fireEvent.click(location2Checkbox);
    expect(location2Checkbox.checked).toBe(true);

    // Click to deselect location 1
    fireEvent.click(location1Checkbox);
    expect(location1Checkbox.checked).toBe(false);
  });

  it('should make API call with correct data when form is submitted', async () => {
    const { fetchApi } = vi.mocked(await import('../../../utils/ApiUtils'));

    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    // Toggle some selections
    const location2Checkbox = screen.getByLabelText('Location 2');
    const location1Checkbox = screen.getByLabelText('Location 1');

    fireEvent.click(location2Checkbox); // Select location 2
    fireEvent.click(location1Checkbox); // Deselect location 1

    // Submit the form
    const saveButton = screen.getByText('Save Changes');
    fireEvent.click(saveButton);

    // Wait for the API call to be made
    await waitFor(() => {
      expect(fetchApi).toHaveBeenCalledWith('/api/Account/update-account', mockToken, {
        method: 'POST',
        body: {
          accountId: mockAccount.accountId,
          name: 'Test Account',
          locations: [
            { systemSourceLocationId: 'loc2', name: 'Location 2' },
            { systemSourceLocationId: 'loc3', name: 'Location 3' },
          ],
        },
      });
    });

    // Should call success callbacks
    expect(mockOnCancel).toHaveBeenCalled();
    expect(mockOnAccountUpdated).toHaveBeenCalled();
    expect(mockOnSuccess).toHaveBeenCalledWith('Account updated successfully');
  });

  it('should call onCancel when cancel button is clicked', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
  });

  it('should handle empty account locations', () => {
    const emptyAccount = {
      ...mockAccount,
      locations: [],
    };

    render(
      <UpdateAccountForm
        account={emptyAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    const location1Checkbox = screen.getByLabelText('Location 1') as HTMLInputElement;
    const location2Checkbox = screen.getByLabelText('Location 2') as HTMLInputElement;

    expect(location1Checkbox.checked).toBe(false);
    expect(location2Checkbox.checked).toBe(false);
  });

  it('should handle empty available locations', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={[]}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    expect(screen.getByText('Edit Account')).toBeInTheDocument();
    expect(screen.getByText('Save Changes')).toBeInTheDocument();
  });

  it('should preserve initial selections when component re-renders', () => {
    const { rerender } = render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    const location1Checkbox = screen.getByLabelText('Location 1') as HTMLInputElement;
    const location3Checkbox = screen.getByLabelText('Location 3') as HTMLInputElement;

    expect(location1Checkbox.checked).toBe(true);
    expect(location3Checkbox.checked).toBe(true);

    // Re-render with same props
    rerender(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    expect(location1Checkbox.checked).toBe(true);
    expect(location3Checkbox.checked).toBe(true);
  });

  it('should prevent submission when no locations are selected', async () => {
    const { fetchApi } = vi.mocked(await import('../../../utils/ApiUtils'));

    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    // Deselect all locations
    const location1Checkbox = screen.getByLabelText('Location 1');
    const location3Checkbox = screen.getByLabelText('Location 3');

    fireEvent.click(location1Checkbox); // Deselect location 1
    fireEvent.click(location3Checkbox); // Deselect location 3

    // Submit the form
    const saveButton = screen.getByText('Save Changes');
    fireEvent.click(saveButton);

    // Should not call the API
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it('should show validation error when no locations are selected', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    // Deselect all locations
    const location1Checkbox = screen.getByLabelText('Location 1');
    const location3Checkbox = screen.getByLabelText('Location 3');

    fireEvent.click(location1Checkbox); // Deselect location 1
    fireEvent.click(location3Checkbox); // Deselect location 3

    // Submit the form
    const saveButton = screen.getByText('Save Changes');
    fireEvent.click(saveButton);

    // Should show validation error
    expect(screen.getByText('Please select at least one location')).toBeInTheDocument();
  });

  it('should allow changing account name', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    const accountNameField = screen.getByLabelText('Account Name') as HTMLInputElement;

    // Clear and type new name
    fireEvent.change(accountNameField, { target: { value: '' } });
    fireEvent.change(accountNameField, { target: { value: 'Updated Account Name' } });

    expect(accountNameField.value).toBe('Updated Account Name');
  });

  it('should show validation error when account name is empty', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    const accountNameField = screen.getByLabelText('Account Name');

    // Clear the field
    fireEvent.change(accountNameField, { target: { value: '' } });
    fireEvent.blur(accountNameField);

    // Should show validation error
    expect(screen.getByText('Account name is required')).toBeInTheDocument();
  });

  it('should show validation error when account name is too short', () => {
    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    const accountNameField = screen.getByLabelText('Account Name');

    // Enter a short name
    fireEvent.change(accountNameField, { target: { value: 'A' } });
    fireEvent.blur(accountNameField);

    // Should show validation error
    expect(screen.getByText('Account name must be at least 2 characters long')).toBeInTheDocument();
  });

  it('should make API call with updated account name', async () => {
    const { fetchApi } = vi.mocked(await import('../../../utils/ApiUtils'));

    render(
      <UpdateAccountForm
        account={mockAccount}
        allLocationsForInstance={mockAllLocations}
        token={mockToken}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
        onCancel={mockOnCancel}
        onAccountUpdated={mockOnAccountUpdated}
      />
    );

    const accountNameField = screen.getByLabelText('Account Name');

    // Change the account name
    fireEvent.change(accountNameField, { target: { value: 'Updated Account Name' } });

    // Submit the form
    const saveButton = screen.getByText('Save Changes');
    fireEvent.click(saveButton);

    // Wait for the API call to be made
    await waitFor(() => {
      expect(fetchApi).toHaveBeenCalledWith('/api/Account/update-account', mockToken, {
        method: 'POST',
        body: {
          accountId: mockAccount.accountId,
          name: 'Updated Account Name',
          locations: [
            { systemSourceLocationId: 'loc1', name: 'Location 1' },
            { systemSourceLocationId: 'loc3', name: 'Location 3' },
          ],
        },
      });
    });

    // Should call success callbacks
    expect(mockOnCancel).toHaveBeenCalled();
    expect(mockOnAccountUpdated).toHaveBeenCalled();
    expect(mockOnSuccess).toHaveBeenCalledWith('Account updated successfully');
  });
});
