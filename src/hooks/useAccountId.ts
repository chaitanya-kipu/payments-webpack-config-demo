import { useState, useEffect } from 'react';
import { fetchApi, ApiError } from '../utils/ApiUtils';

interface GetAccountIdResponse {
  accountId: string;
}

interface UseAccountIdResult {
  accountId: string | null;
  accountIdLoading: boolean;
  accountIdError: string | null;
}

export function useAccountId(
  token: string | null,
  instanceId: string,
  locationId: string,
  checkChargesEnabled: boolean = false
): UseAccountIdResult {
  const [accountId, setAccountId] = useState<string | null>(null);
  const [accountIdLoading, setAccountIdLoading] = useState(true);
  const [accountIdError, setAccountIdError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAccountId = async () => {
      if (!token) {
        setAccountIdLoading(false);
        return;
      }

      try {
        setAccountIdLoading(true);
        setAccountIdError(null);

        const response = await fetchApi<GetAccountIdResponse>(
          `/api/account/get-account-id?instanceId=${encodeURIComponent(instanceId)}&locationId=${encodeURIComponent(locationId)}&checkChargesEnabled=${checkChargesEnabled}`,
          token
        );

        if (response?.accountId) {
          setAccountId(response.accountId);
        } else {
          throw new Error('Account ID not found in response');
        }
      } catch (error) {
        console.error('Error fetching account ID:', error);

        if (error instanceof ApiError) {
          setAccountIdError(error.message);
        } else {
          setAccountIdError(error instanceof Error ? error.message : 'Failed to fetch account ID');
        }
      } finally {
        setAccountIdLoading(false);
      }
    };

    fetchAccountId();
  }, [token, instanceId, locationId]);

  return {
    accountId,
    accountIdLoading,
    accountIdError,
  };
}
