import { useState, useEffect } from 'react';

interface UseTokenProps {
  getToken: () => Promise<string>;
  onError?: (error: string) => void;
}

export function useToken({ getToken, onError }: UseTokenProps) {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchToken = async () => {
      try {
        const token = await getToken();
        setToken(token);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch token';
        setError(errorMessage);
        onError?.(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    fetchToken();
  }, [getToken, onError]);

  return { token, isLoading, error };
}
