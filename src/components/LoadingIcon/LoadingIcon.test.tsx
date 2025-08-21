import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import LoadingIcon from './LoadingIcon';

describe('LoadingIcon', () => {
  it('renders with default props', () => {
    render(<LoadingIcon />);

    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders with custom text', () => {
    const customText = 'Please wait...';
    render(<LoadingIcon text={customText} />);

    expect(screen.getByText(customText)).toBeInTheDocument();
  });

  it('hides text when showText is false', () => {
    render(<LoadingIcon showText={false} />);

    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
  });

  it('applies custom className', () => {
    const customClass = 'custom-loading-class';
    const { container } = render(<LoadingIcon className={customClass} />);

    expect(container.firstChild).toHaveClass(customClass);
  });

  it('renders icon with custom size', () => {
    const customSize = 48;
    render(<LoadingIcon size={customSize} />);

    const icon = screen.getByLabelText('Loading');
    expect(icon).toHaveAttribute('width', customSize.toString());
    expect(icon).toHaveAttribute('height', customSize.toString());
  });

  it('renders with both icon and text by default', () => {
    render(<LoadingIcon />);

    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders with light variant for buttons', () => {
    render(<LoadingIcon variant="light" text="Saving..." />);

    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    expect(screen.getByText('Saving...')).toBeInTheDocument();
  });
});
