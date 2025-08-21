import styles from './DisplayMessage.module.css';

export interface DisplayMessageProps {
  className?: string;
  showText?: string;
  type?: 'error' | 'success' | 'info';
}

/**
 * DisplayMessage is a reusable component for showing status messages to users.
 *
 * @component
 * @param {Object} props - The props for DisplayMessage.
 * @param {string} [props.className] - Additional CSS class names to apply to the container.
 * @param {string} [props.showText='An error has occurred.'] - The message text to display.
 * @param {'error' | 'success' | 'info'} [props.type='error'] - The type of message, which determines the styling.
 *
 * @example
 * // Basic usage
 * <DisplayMessage showText="Payment successful!" type="success" />
 *
 * @example
 * // With custom class name
 * <DisplayMessage className="my-custom-class" showText="Something went wrong." type="error" />
 */
export default function DisplayMessage({
  className = '',
  showText = 'An error has occurred.',
  type = 'error',
}: DisplayMessageProps) {
  const combineClassNames = (...classNames: string[]) => {
    return classNames.filter(Boolean).join(' ');
  };

  const typeStyles = {
    error: styles.errorText,
    success: styles.successText,
    info: styles.infoText,
  };

  if (!showText) return null;

  return (
    <div className={combineClassNames(styles.messageContainer, className)}>
      <span className={combineClassNames(styles.messageText, typeStyles[type])}>{showText}</span>
    </div>
  );
}
