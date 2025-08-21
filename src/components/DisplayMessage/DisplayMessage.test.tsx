import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import DisplayMessage from './DisplayMessage';

describe('DisplayMessage', () => {
  it('renders with default props', () => {
    render(<DisplayMessage />);

    expect(screen.getByText('An error has occurred.')).toBeInTheDocument();
  });

  it('renders with custom text', () => {
    const customText = 'This is a custom message';
    render(<DisplayMessage showText={customText} />);

    expect(screen.getByText(customText)).toBeInTheDocument();
  });

  it('renders error type message', () => {
    const errorText = 'An error occurred';
    render(<DisplayMessage showText={errorText} type="error" />);

    const messageClassName = screen.getByText(errorText).className;
    expect(messageClassName).contains('errorText');
  });

  it('renders success type message', () => {
    const successText = 'Operation successful';
    render(<DisplayMessage showText={successText} type="success" />);

    const messageClassName = screen.getByText(successText).className;
    expect(messageClassName).contains('successText');
  });

  it('renders info type message', () => {
    const infoText = 'This is an informational message';
    render(<DisplayMessage showText={infoText} type="info" />);

    const messageClassName = screen.getByText(infoText).className;
    expect(messageClassName).contains('infoText');
  });

  it('applies custom className', () => {
    const customClass = 'custom-message-class';
    const { container } = render(<DisplayMessage className={customClass} />);

    expect(container.firstChild).toHaveClass(customClass);
  });
});
