import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import SearchableMultiselect, { type MultiselectOption } from './SearchableMultiselect';

describe('SearchableMultiselect Component', () => {
  const mockOptions: MultiselectOption[] = [
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
    { value: 'option3', label: 'Option 3', disabled: true },
    { value: 'option4', label: 'Option 4' },
    { value: 'searchable', label: 'Searchable Option' },
  ];

  const defaultProps = {
    id: 'test-multiselect',
    name: 'test-field',
    options: mockOptions,
    value: [],
    onChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Component Rendering', () => {
    it('renders with default placeholder', () => {
      render(<SearchableMultiselect {...defaultProps} />);

      expect(screen.getByText('Select options...')).toBeInTheDocument();
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('renders with custom placeholder', () => {
      render(<SearchableMultiselect {...defaultProps} placeholder="Choose items" />);

      expect(screen.getByText('Choose items')).toBeInTheDocument();
    });

    it('renders hidden select element for form submission', () => {
      render(<SearchableMultiselect {...defaultProps} />);

      const hiddenSelect = document.querySelector('select[multiple]');
      expect(hiddenSelect).toBeInTheDocument();
      expect(hiddenSelect).toHaveStyle({ display: 'none' });
      expect(hiddenSelect).toHaveAttribute('name', 'test-field');
    });

    it('displays selected count when multiple items selected', () => {
      render(<SearchableMultiselect {...defaultProps} value={['option1', 'option2']} />);

      expect(screen.getByText('2 items selected')).toBeInTheDocument();
    });

    it('displays single selected item label', () => {
      render(<SearchableMultiselect {...defaultProps} value={['option1']} />);

      // Check the display text in the trigger shows the selected item
      const trigger = screen.getByRole('combobox');
      expect(trigger).toHaveTextContent('Option 1');
    });
  });

  describe('Dropdown Interaction', () => {
    it('opens dropdown when clicked', async () => {
      const user = userEvent.setup();
      render(<SearchableMultiselect {...defaultProps} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
        expect(screen.getByRole('option', { name: /Option 1/ })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: /Option 2/ })).toBeInTheDocument();
      });
    });

    it('closes dropdown when clicking outside', async () => {
      const user = userEvent.setup();
      render(
        <div>
          <SearchableMultiselect {...defaultProps} />
          <div data-testid="outside">Outside element</div>
        </div>
      );

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      const outside = screen.getByTestId('outside');
      await user.click(outside);

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
    });

    it('closes dropdown on Escape key', async () => {
      const user = userEvent.setup();
      render(<SearchableMultiselect {...defaultProps} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      // Focus the trigger and press Escape
      trigger.focus();
      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
    });

    it('opens dropdown on Enter key', async () => {
      const user = userEvent.setup();
      render(<SearchableMultiselect {...defaultProps} />);

      const trigger = screen.getByRole('combobox');
      trigger.focus();
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });
    });
  });

  describe('Option Selection', () => {
    it('selects option when clicked', async () => {
      const mockOnChange = vi.fn();
      const user = userEvent.setup();

      render(<SearchableMultiselect {...defaultProps} onChange={mockOnChange} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      const option1 = screen.getByRole('option', { name: /Option 1/ });
      await user.click(option1);

      expect(mockOnChange).toHaveBeenCalledWith(['option1']);
    });

    it('deselects option when clicked again', async () => {
      const mockOnChange = vi.fn();
      const user = userEvent.setup();

      render(
        <SearchableMultiselect {...defaultProps} value={['option1']} onChange={mockOnChange} />
      );

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      const option1 = screen.getByRole('option', { name: /Option 1/ });
      await user.click(option1);

      expect(mockOnChange).toHaveBeenCalledWith([]);
    });

    it('selects multiple options', async () => {
      const mockOnChange = vi.fn();
      const user = userEvent.setup();

      render(<SearchableMultiselect {...defaultProps} onChange={mockOnChange} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      // Select first option
      const option1 = screen.getByRole('option', { name: /Option 1/ });
      await user.click(option1);
      expect(mockOnChange).toHaveBeenNthCalledWith(1, ['option1']);

      // Select second option (dropdown should still be open)
      const option2 = screen.getByRole('option', { name: /Option 2/ });
      await user.click(option2);
      expect(mockOnChange).toHaveBeenNthCalledWith(2, ['option2']);

      // Verify both calls happened
      expect(mockOnChange).toHaveBeenCalledTimes(2);
    });

    it('does not select disabled options', async () => {
      const mockOnChange = vi.fn();
      const user = userEvent.setup();

      render(<SearchableMultiselect {...defaultProps} onChange={mockOnChange} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      const disabledOption = screen.getByRole('option', { name: /Option 3/ });
      await user.click(disabledOption);

      expect(mockOnChange).not.toHaveBeenCalled();
    });
  });

  describe('Search Functionality', () => {
    it('shows search input when searchable is true', async () => {
      const user = userEvent.setup();
      render(<SearchableMultiselect {...defaultProps} searchable={true} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByPlaceholderText('Search options...')).toBeInTheDocument();
      });
    });

    it('hides search input when searchable is false', async () => {
      const user = userEvent.setup();
      render(<SearchableMultiselect {...defaultProps} searchable={false} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.queryByPlaceholderText('Search options...')).not.toBeInTheDocument();
      });
    });

    it('filters options based on search term', async () => {
      const user = userEvent.setup();
      render(<SearchableMultiselect {...defaultProps} searchable={true} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByPlaceholderText('Search options...')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText('Search options...');
      await user.type(searchInput, 'search');

      await waitFor(() => {
        expect(screen.getByRole('option', { name: /Searchable Option/ })).toBeInTheDocument();
        expect(screen.queryByRole('option', { name: /^Option 1$/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('option', { name: /^Option 2$/ })).not.toBeInTheDocument();
      });
    });

    it('shows no options message when search has no results', async () => {
      const user = userEvent.setup();
      render(<SearchableMultiselect {...defaultProps} searchable={true} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByPlaceholderText('Search options...')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText('Search options...');
      await user.type(searchInput, 'nonexistent');

      await waitFor(() => {
        expect(screen.getByText('No options found')).toBeInTheDocument();
      });
    });

    it('clears search when dropdown closes', async () => {
      const user = userEvent.setup();
      render(
        <div>
          <SearchableMultiselect {...defaultProps} searchable={true} />
          <div data-testid="outside">Outside</div>
        </div>
      );

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      const searchInput = screen.getByPlaceholderText('Search options...');
      await user.type(searchInput, 'search');

      const outside = screen.getByTestId('outside');
      await user.click(outside);

      await user.click(trigger);

      await waitFor(() => {
        const newSearchInput = screen.getByPlaceholderText('Search options...');
        expect(newSearchInput).toHaveValue('');
      });
    });
  });

  describe('Selected Items Display', () => {
    it('displays selected items as tags', () => {
      render(<SearchableMultiselect {...defaultProps} value={['option1', 'option2']} />);

      // Check for the tags in the selected items area (not the dropdown)
      const selectedTags = screen.getAllByText(/Option [12]/);
      expect(selectedTags.length).toBeGreaterThanOrEqual(2);

      // Verify remove buttons are present
      expect(screen.getByLabelText('Remove Option 1')).toBeInTheDocument();
      expect(screen.getByLabelText('Remove Option 2')).toBeInTheDocument();
    });

    it('removes item when clicking remove button', async () => {
      const mockOnChange = vi.fn();
      const user = userEvent.setup();

      render(
        <SearchableMultiselect
          {...defaultProps}
          value={['option1', 'option2']}
          onChange={mockOnChange}
        />
      );

      const removeButtons = screen.getAllByLabelText(/Remove/);
      await user.click(removeButtons[0]); // Remove first item

      expect(mockOnChange).toHaveBeenCalledWith(['option2']);
    });

    it('does not show remove buttons when disabled', () => {
      render(<SearchableMultiselect {...defaultProps} value={['option1']} disabled={true} />);

      expect(screen.queryByLabelText(/Remove/)).not.toBeInTheDocument();
    });
  });

  describe('Disabled State', () => {
    it('does not open dropdown when disabled', async () => {
      const user = userEvent.setup();
      render(<SearchableMultiselect {...defaultProps} disabled={true} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('applies disabled styling', () => {
      render(<SearchableMultiselect {...defaultProps} disabled={true} />);

      const trigger = screen.getByRole('combobox');
      expect(trigger).toHaveAttribute('tabIndex', '-1');
    });

    it('disables hidden select element', () => {
      render(<SearchableMultiselect {...defaultProps} disabled={true} />);

      const hiddenSelect = document.querySelector('select[multiple]');
      expect(hiddenSelect).toBeDisabled();
    });
  });

  describe('Required Field', () => {
    it('sets required attribute on hidden select', () => {
      render(<SearchableMultiselect {...defaultProps} required={true} />);

      const hiddenSelect = document.querySelector('select[multiple]');
      expect(hiddenSelect).toBeRequired();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA attributes', () => {
      render(<SearchableMultiselect {...defaultProps} ariaLabel="Test Multiselect" />);

      const trigger = screen.getByRole('combobox');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
      expect(trigger).toHaveAttribute('aria-label', 'Test Multiselect');
    });

    it('updates aria-expanded when dropdown opens', async () => {
      const user = userEvent.setup();
      render(<SearchableMultiselect {...defaultProps} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });
    });

    it('has proper option roles and aria-selected', async () => {
      const user = userEvent.setup();
      render(<SearchableMultiselect {...defaultProps} value={['option1']} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        const options = screen.getAllByRole('option');
        expect(options).toHaveLength(5);

        const selectedOption = screen.getByRole('option', { name: /Option 1/ });
        expect(selectedOption).toHaveAttribute('aria-selected', 'true');

        const unselectedOption = screen.getByRole('option', { name: /Option 2/ });
        expect(unselectedOption).toHaveAttribute('aria-selected', 'false');
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles empty options array', () => {
      render(<SearchableMultiselect {...defaultProps} options={[]} />);

      expect(screen.getByText('Select options...')).toBeInTheDocument();
    });

    it('shows no options available message for empty options', async () => {
      const user = userEvent.setup();
      render(<SearchableMultiselect {...defaultProps} options={[]} />);

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByText('No options available')).toBeInTheDocument();
      });
    });

    it('calls onBlur when dropdown closes', async () => {
      const mockOnBlur = vi.fn();
      const user = userEvent.setup();

      render(
        <div>
          <SearchableMultiselect {...defaultProps} onBlur={mockOnBlur} />
          <div data-testid="outside">Outside</div>
        </div>
      );

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      const outside = screen.getByTestId('outside');
      await user.click(outside);

      await waitFor(() => {
        expect(mockOnBlur).toHaveBeenCalled();
      });
    });

    it('handles invalid selected values gracefully', () => {
      render(<SearchableMultiselect {...defaultProps} value={['nonexistent']} />);

      // Should not crash and should show placeholder since no valid options are selected
      expect(screen.getByText('Select options...')).toBeInTheDocument();
    });
  });
});
