import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import ComponentTemplate from './ComponentTemplate';

// Mock environment variables
vi.mock('import.meta.env', () => ({
  VITE_REACT_APP_API_URL: 'https://localhost:7218',
}));

// Mock the fetch function
const mockFetch = vi.fn();
window.fetch = mockFetch;

describe('ComponentTemplate', () => {
  const mockProps = {
    title: 'Test Component',
    getToken: vi.fn().mockResolvedValue('mock-token'),
    currency: 'usd',
    onError: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockReset();
  });

  it('renders component with title and currency', () => {
    render(<ComponentTemplate {...mockProps} />);
    expect(mockProps.getToken).toHaveBeenCalled();
  });
});
