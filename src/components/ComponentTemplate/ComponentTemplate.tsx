/**
 * Props interface for the TemplateComponent, just for demonstration purposes.
 * This interface defines the properties that the component accepts.
 * @interface Props
 * @property {string} title - The title of the component
 * @property {(status: string) => void} [onSuccess] - Optional callback for successful operations
 * @property {(error: string) => void} [onError] - Optional callback for error handling
 */
interface Props {
  title: string;
  getToken: () => Promise<string>;
  currency: string;
  onSuccess?: (status: string) => void;
  onError?: (error: string) => void;
}

/**
 * TemplateComponent - A reusable component template
 *
 * @component
 * @example
 * ```tsx
 * <TemplateComponent
 *   title="Payment"
 *   getToken={getAuthToken}
 *   amount={100}
 *   currency="usd"
 *   returnUrl="http://localhost:5173"
 *   onSuccess={(status) => console.log(status)}
 *   onError={(error) => console.error(error)}
 * />
 * ```
 * */
import { useToken } from '../../hooks/useToken';
import DisplayMessage from '../DisplayMessage/DisplayMessage';
import LoadingIcon from '../LoadingIcon/LoadingIcon';

export default function ComponentTemplate({ title, getToken, currency, onError }: Props) {
  const { token, isLoading, error } = useToken({
    getToken,
    onError: (error) => onError && onError(error),
  });

  if (isLoading) return <LoadingIcon />;
  if (error) return <DisplayMessage type="error" showText={`Error: ${error}`} />;
  if (!token) return <DisplayMessage type="error" showText="Error: Token not found" />;

  return (
    <div className="template-component">
      {/* Add your component implementation here */}
      <>{title + currency}</>
    </div>
  );
}
