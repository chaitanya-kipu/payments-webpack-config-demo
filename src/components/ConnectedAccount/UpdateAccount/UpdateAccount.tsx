import { useState, useEffect } from 'react';
import { useToken } from '../../../hooks/useToken';
import { fetchApi, ApiError } from '../../../utils/ApiUtils';
import type { IAccountLocationDTO } from '../IAccountLocationDTO';
import styles from './UpdateAccount.module.css';
import UpdateAccountForm from './UpdateAccountForm';
import LoadingIcon from '../../LoadingIcon/LoadingIcon';
import DisplayMessage from '../../DisplayMessage/DisplayMessage';

interface IAccountDTO {
  accountId: string;
  stripeAccountId: string;
  email: string;
  name: string;
  locations: Array<{
    systemSourceLocationId: string;
    name: string;
  }>;
}

interface IApiResponse {
  accounts: IAccountDTO[];
}

interface IProps {
  getToken: () => Promise<string>;
  systemSourceInstanceId: string;
  allLocationsForInstance: IAccountLocationDTO[];
  onSuccess?: (status: string) => void;
  onError?: (error: string) => void;
}

export default function UpdateAccount({
  getToken,
  systemSourceInstanceId,
  allLocationsForInstance,
  onSuccess,
  onError,
}: IProps) {
  const [accounts, setAccounts] = useState<IAccountDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingAccount, setEditingAccount] = useState<IAccountDTO | null>(null);

  const {
    token,
    isLoading: tokenLoading,
    error: tokenError,
  } = useToken({
    getToken,
    onError: (error) => onError && onError(error),
  });

  const handleEditAccount = (account: IAccountDTO) => {
    setEditingAccount(account);
  };

  const handleCancelEdit = () => {
    setEditingAccount(null);
  };

  const handleAccountUpdated = async () => {
    // Refresh the accounts list
    if (!token) return;

    try {
      const response = await fetchApi<IApiResponse>(
        `/api/Account/get-accounts-of-instance?instanceId=${encodeURIComponent(systemSourceInstanceId)}`,
        token
      );
      if (response && response.accounts) {
        setAccounts(response.accounts);
      }
    } catch (err) {
      console.error('Error refreshing accounts:', err);
      const errorMessage = err instanceof ApiError ? err.message : 'Failed to refresh accounts';
      onError?.(errorMessage);
    }
  };

  // Fetch accounts when token is available or handle no token case
  useEffect(() => {
    if (!token && !tokenLoading) {
      // Token is not available and not loading - stop loading state
      setIsLoading(false);
      return;
    }

    if (!token) return; // Still loading token

    const fetchAccounts = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetchApi<IApiResponse>(
          `/api/Account/get-accounts-of-instance?instanceId=${encodeURIComponent(systemSourceInstanceId)}`,
          token
        );

        if (response && response.accounts) {
          setAccounts(response.accounts);
        } else {
          setAccounts([]);
        }
      } catch (err) {
        console.error('Error fetching accounts:', err);
        const errorMessage = err instanceof ApiError ? err.message : 'Failed to fetch accounts';
        setError(errorMessage);
        onError?.(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAccounts();
  }, [token, tokenLoading, systemSourceInstanceId, onError]);

  if (tokenLoading || isLoading)
    return (
      <div className={styles.loadingState}>
        <LoadingIcon />
      </div>
    );
  if (tokenError) return <DisplayMessage type="error" showText={`Error: ${tokenError}`} />;
  if (!token) return <DisplayMessage type="error" showText="Error: Token not found" />;
  if (error) return <DisplayMessage type="error" showText={`Error: ${error}`} />;

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Accounts</h3>

      {accounts.length === 0 ? (
        <div className={styles.emptyState}>
          <p>No connected accounts found for this instance.</p>
        </div>
      ) : (
        <div className={styles.accountsList}>
          {accounts.map((account) => (
            <div key={account.stripeAccountId} className={styles.accountCard}>
              <div className={styles.cardHeader}>
                <div className={styles.accountInfo}>
                  <div className={styles.accountName}>
                    <strong>Account Name:</strong> {account.name}
                  </div>
                  <div className={styles.accountEmail}>
                    <strong>Email:</strong> {account.email}
                  </div>
                  {editingAccount?.stripeAccountId !== account.stripeAccountId && (
                    <div className={styles.locationsSection}>
                      <strong>Locations:</strong>
                      {account.locations.length > 0 ? (
                        <ul className={styles.locationsList}>
                          {account.locations.map(
                            (location: { systemSourceLocationId: string; name: string }) => (
                              <li
                                key={location.systemSourceLocationId}
                                className={styles.locationItem}
                              >
                                {location.name}
                              </li>
                            )
                          )}
                        </ul>
                      ) : (
                        <span className={styles.noLocations}> No locations assigned</span>
                      )}
                    </div>
                  )}
                </div>
                {editingAccount?.stripeAccountId !== account.stripeAccountId && (
                  <button onClick={() => handleEditAccount(account)} className={styles.editButton}>
                    Edit
                  </button>
                )}
              </div>

              {editingAccount?.stripeAccountId === account.stripeAccountId && (
                <UpdateAccountForm
                  account={editingAccount}
                  allLocationsForInstance={allLocationsForInstance}
                  token={token}
                  onSuccess={onSuccess || (() => {})}
                  onError={onError || (() => {})}
                  onCancel={handleCancelEdit}
                  onAccountUpdated={handleAccountUpdated}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
