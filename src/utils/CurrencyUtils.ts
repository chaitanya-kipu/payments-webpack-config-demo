/**
 * Formats a numeric amount as a currency string
 * @param amount - The numeric amount to format
 * @param currency - The currency code (e.g., 'usd', 'eur')
 * @returns Formatted currency string (e.g., '$100.50')
 */
export const formatAmount = (amount: number, currency: string): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Formats user input for currency entry by removing invalid characters and limiting decimal places
 * @param value - The string value from user input
 * @returns Cleaned string suitable for currency input (e.g., '100.99')
 */
export const formatCurrencyInput = (value: string): string => {
  // Remove all non-digit characters except decimal point
  const numericValue = value.replace(/[^0-9.]/g, '');

  // Split by decimal point
  const parts = numericValue.split('.');

  // Keep only first decimal point and limit to 2 decimal places
  if (parts.length > 2) {
    return parts[0] + '.' + parts[1].substring(0, 2);
  }

  if (parts.length === 2) {
    return parts[0] + '.' + parts[1].substring(0, 2);
  }

  return numericValue;
};
