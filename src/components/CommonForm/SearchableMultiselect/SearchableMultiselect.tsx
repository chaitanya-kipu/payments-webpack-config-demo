import React, { useState, useRef, useEffect } from 'react';
import styles from './SearchableMultiselect.module.css';

export interface MultiselectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SearchableMultiselectProps {
  id: string;
  name: string;
  options: MultiselectOption[];
  value: string[];
  onChange: (values: string[]) => void;
  onBlur?: () => void;
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  borderStyle?: string;
  ariaLabel?: string;
}

export default function SearchableMultiselect({
  id,
  name,
  options,
  value = [],
  onChange,
  onBlur,
  placeholder = 'Select options...',
  searchable = true,
  disabled = false,
  required = false,
  className = '',
  borderStyle,
  ariaLabel,
}: SearchableMultiselectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter options based on search term
  const filteredOptions =
    searchable && searchTerm
      ? options.filter(
          (option) =>
            option.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
            option.value.toLowerCase().includes(searchTerm.toLowerCase())
        )
      : options;

  // Get selected options for display
  const selectedOptions = options.filter((option) => value.includes(option.value));

  // Handle clicking outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
        onBlur?.();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onBlur]);

  const handleToggle = () => {
    if (!disabled) {
      setIsOpen(!isOpen);
      setSearchTerm('');
    }
  };

  const handleOptionClick = (optionValue: string, optionDisabled?: boolean) => {
    if (optionDisabled || disabled) return;

    const newValue = value.includes(optionValue)
      ? value.filter((v) => v !== optionValue)
      : [...value, optionValue];

    onChange(newValue);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    // Extract values from the native select element
    const selectedValues = Array.from(e.target.selectedOptions).map((option) => option.value);
    onChange(selectedValues);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setSearchTerm('');
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      }
    }
  };

  const getDisplayText = () => {
    if (selectedOptions.length === 0) {
      return placeholder;
    } else if (selectedOptions.length === 1) {
      return selectedOptions[0].label;
    } else {
      return `${selectedOptions.length} items selected`;
    }
  };

  return (
    <div ref={containerRef} className={`${styles.multiselectContainer} ${className}`}>
      {/* Hidden select for form submission */}
      <select
        name={name}
        multiple
        value={value}
        onChange={handleSelectChange}
        style={{ display: 'none' }}
        required={required}
        disabled={disabled}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>

      {/* Custom display */}
      <div
        id={id}
        className={`${styles.multiselectTrigger} ${isOpen ? styles.open : ''} ${disabled ? styles.disabled : ''}`}
        style={{ border: borderStyle }}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        tabIndex={disabled ? -1 : 0}
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        data-required={required}
      >
        <span className={styles.displayText}>{getDisplayText()}</span>
        <span className={`${styles.arrow} ${isOpen ? styles.arrowUp : styles.arrowDown}`}>▼</span>
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div className={styles.dropdown}>
          {searchable && (
            <div className={styles.searchContainer}>
              <input
                type="text"
                className={styles.searchInput}
                placeholder="Search options..."
                value={searchTerm}
                onChange={handleSearchChange}
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
            </div>
          )}

          <div className={styles.optionsList} role="listbox">
            {filteredOptions.length === 0 ? (
              <div className={styles.noOptions}>
                {searchTerm ? 'No options found' : 'No options available'}
              </div>
            ) : (
              filteredOptions.map((option) => (
                <div
                  key={option.value}
                  className={`${styles.option} 
                    ${value.includes(option.value) ? styles.selected : ''} 
                    ${option.disabled ? styles.disabled : ''}`}
                  onClick={() => handleOptionClick(option.value, option.disabled)}
                  role="option"
                  aria-selected={value.includes(option.value)}
                >
                  <span className={styles.checkbox}>{value.includes(option.value) ? '✓' : ''}</span>
                  <span className={styles.optionLabel}>{option.label}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Selected items display */}
      {selectedOptions.length > 0 && (
        <div className={styles.selectedItems}>
          {selectedOptions.map((option) => (
            <span key={option.value} className={styles.selectedTag}>
              {option.label}
              {!disabled && (
                <button
                  type="button"
                  className={styles.removeTag}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOptionClick(option.value);
                  }}
                  aria-label={`Remove ${option.label}`}
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
