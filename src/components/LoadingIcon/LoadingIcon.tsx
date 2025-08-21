import { BiLoader } from 'react-icons/bi';
import styles from './LoadingIcon.module.css';

export interface LoadingIconProps {
  size?: number;
  className?: string;
  text?: string;
  showText?: boolean;
  variant?: 'default' | 'light';
}

export default function LoadingIcon({
  size = 24,
  className,
  text = 'Loading...',
  showText = true,
  variant = 'default',
}: LoadingIconProps) {
  const isLight = variant === 'light';

  return (
    <div
      className={`${styles.loadingContainer} ${className || ''}`}
      style={{
        flexDirection: isLight ? 'row' : undefined,
        gap: isLight ? '6px' : undefined,
      }}
    >
      <BiLoader
        size={size}
        className={styles.spinner}
        style={{
          color: isLight ? 'white' : undefined,
        }}
        aria-label="Loading"
      />
      {showText && (
        <span
          className={styles.loadingText}
          style={{
            color: isLight ? 'white' : undefined,
          }}
        >
          {text}
        </span>
      )}
    </div>
  );
}
