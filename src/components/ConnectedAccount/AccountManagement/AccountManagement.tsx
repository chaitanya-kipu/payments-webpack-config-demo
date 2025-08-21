import React, { useState } from 'react';
import { useToken } from '../../../hooks/useToken';
import { useAccountId } from '../../../hooks/useAccountId';
import {
  ConnectAccountManagement,
  ConnectAccountOnboarding,
  ConnectComponentsProvider,
  ConnectDisputesList,
  ConnectPayments,
  ConnectPayouts,
} from '@stripe/react-connect-js';
import { loadConnectAndInitialize } from '@stripe/connect-js';
import { BiMoney } from 'react-icons/bi';
import { HiRocketLaunch } from 'react-icons/hi2';
import { MdAccountBalance, MdOutlinePayment } from 'react-icons/md';
import { fetchApi } from '../../../utils/ApiUtils';
import LoadingIcon from '../../LoadingIcon/LoadingIcon';
import DisplayMessage from '../../DisplayMessage/DisplayMessage';

interface AccountManagementProps {
  getToken: () => Promise<string>;
  instanceId: string;
  locationId: string;
  metadata: Record<string, string>;
}

interface CreateAccountSessionRequest {
  instanceId: string;
  locationId: string;
  metadata: Record<string, string>;
}

interface CreateAccountSessionResponse {
  clientSecret: string;
}

export default function AccountManagement({
  getToken,
  instanceId,
  locationId,
  metadata,
}: AccountManagementProps) {
  const [activeTab, setActiveTab] = useState<
    'account' | 'payments' | 'payouts' | 'onboarding' | 'disputes'
  >('account');

  const [showMessage, setShowMessage] = useState(false);
  const [componentProps, setComponentProps] = useState({});

  const { token, isLoading, error } = useToken({
    getToken,
    onError: (error) => {
      setShowMessage(true);
      setComponentProps({ type: 'error', showText: `Error: ${error}` });
    },
  });

  const { accountId, accountIdLoading, accountIdError } = useAccountId(
    token,
    instanceId,
    locationId
  );

  if (isLoading || accountIdLoading) return <LoadingIcon />;
  if (error) return <DisplayMessage type="error" showText={`Error: ${error}`} />;
  if (!token) return <DisplayMessage type="error" showText="Error: Token not found" />;
  if (accountIdError) return <DisplayMessage type="error" showText={`Error: ${accountIdError}`} />;
  if (!accountId) return <DisplayMessage type="error" showText="Error: Account ID not found" />;

  const fetchClientSecret = async () => {
    try {
      const requestBody: CreateAccountSessionRequest = {
        instanceId,
        locationId,
        metadata,
      };

      const response = await fetchApi<CreateAccountSessionResponse>(
        '/api/AccountSession/create-account-session',
        token,
        {
          method: 'POST',
          body: requestBody,
        }
      );

      if (response?.clientSecret) {
        return response.clientSecret;
      } else {
        throw new Error('Failed to create session');
      }
    } catch (error) {
      setShowMessage(true);
      setComponentProps({ type: 'error', showText: `Error creating session: ${error}` });
      throw error;
    }
  };

  const stripeConnectInstance = loadConnectAndInitialize({
    publishableKey: import.meta.env.VITE_REACT_APP_STRIPE_PUBLIC_KEY,
    fetchClientSecret: fetchClientSecret,
    appearance: {
      variables: {
        colorPrimary: '#228403', //optional appearance param,
      },
    },
  });

  const tabButtonStyle = (isActive: boolean): React.CSSProperties => ({
    padding: '0.75rem 1.5rem',
    border: 'none',
    backgroundColor: isActive ? '#007bff' : '#f8f9fa',
    color: isActive ? 'white' : '#333',
    cursor: 'pointer',
    borderRadius: '4px 4px 0 0',
    fontSize: '0.9rem',
    fontWeight: '500',
    marginRight: '2px',
    transition: 'all 0.2s ease',
  });

  const tabContainerStyle: React.CSSProperties = {
    border: '1px solid #dee2e6',
    borderRadius: '0 4px 4px 4px',
    backgroundColor: 'white',
    minHeight: '400px',
  };

  const tabContentStyle: React.CSSProperties = {
    padding: '1rem',
  };

  const mouseOverBackgroundColor = '#e9ecef';
  const mouseLeaveBackgroundColor = '#f8f9fa';

  return (
    <ConnectComponentsProvider connectInstance={stripeConnectInstance}>
      <div>
        {showMessage && <DisplayMessage {...componentProps} />}

        {/* Tab Navigation */}
        <div style={{ marginBottom: '0', borderBottom: '1px solid #dee2e6' }}>
          <button
            style={tabButtonStyle(activeTab === 'account')}
            onClick={() => setActiveTab('account')}
            onMouseEnter={(e) => {
              if (activeTab !== 'account') {
                e.currentTarget.style.backgroundColor = mouseOverBackgroundColor;
              }
            }}
            onMouseLeave={(e) => {
              if (activeTab !== 'account') {
                e.currentTarget.style.backgroundColor = mouseLeaveBackgroundColor;
              }
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'left' }}>
              <MdAccountBalance size={17} />
              <span style={{ marginLeft: '3px' }}>Account Management</span>
            </div>
          </button>
          <button
            style={tabButtonStyle(activeTab === 'onboarding')}
            onClick={() => setActiveTab('onboarding')}
            onMouseEnter={(e) => {
              if (activeTab !== 'onboarding') {
                e.currentTarget.style.backgroundColor = mouseOverBackgroundColor;
              }
            }}
            onMouseLeave={(e) => {
              if (activeTab !== 'onboarding') {
                e.currentTarget.style.backgroundColor = mouseLeaveBackgroundColor;
              }
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'left' }}>
              <HiRocketLaunch size={17} />
              <span style={{ marginLeft: '3px' }}>Onboarding</span>
            </div>
          </button>
          <button
            style={tabButtonStyle(activeTab === 'payments')}
            onClick={() => setActiveTab('payments')}
            onMouseEnter={(e) => {
              if (activeTab !== 'payments') {
                e.currentTarget.style.backgroundColor = mouseOverBackgroundColor;
              }
            }}
            onMouseLeave={(e) => {
              if (activeTab !== 'payments') {
                e.currentTarget.style.backgroundColor = mouseLeaveBackgroundColor;
              }
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'left' }}>
              <MdOutlinePayment size={17} />
              <span style={{ marginLeft: '3px' }}>Payment List</span>
            </div>
          </button>
          <button
            style={tabButtonStyle(activeTab === 'payouts')}
            onClick={() => setActiveTab('payouts')}
            onMouseEnter={(e) => {
              if (activeTab !== 'payouts') {
                e.currentTarget.style.backgroundColor = mouseOverBackgroundColor;
              }
            }}
            onMouseLeave={(e) => {
              if (activeTab !== 'payouts') {
                e.currentTarget.style.backgroundColor = mouseLeaveBackgroundColor;
              }
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'left' }}>
              <BiMoney size={17} />
              <span style={{ marginLeft: '3px' }}>Payouts</span>
            </div>
          </button>
          <button
            style={tabButtonStyle(activeTab === 'disputes')}
            onClick={() => setActiveTab('disputes')}
          >
            <div style={{ display: 'flex', justifyContent: 'left' }}>
              <MdOutlinePayment size={17} />
              <span style={{ marginLeft: '3px' }}>Disputes</span>
            </div>
          </button>
        </div>

        {/* Tab Content */}
        <div style={tabContainerStyle}>
          <div style={tabContentStyle}>
            {activeTab === 'account' && (
              <div>
                <h4 style={{ marginTop: 0, marginBottom: '1rem', color: '#333' }}>
                  Account Settings & External Accounts
                </h4>
                <ConnectAccountManagement />
              </div>
            )}

            {activeTab === 'onboarding' && (
              <div>
                <h4 style={{ marginTop: 0, marginBottom: '1rem', color: '#333' }}>
                  Account Onboarding
                </h4>
                <ConnectAccountOnboarding
                  onExit={() => {
                    setShowMessage(true);
                    setComponentProps({
                      type: 'info',
                      showText: 'The account has exited onboarding',
                    });
                    // Optionally switch back to account tab after onboarding
                    setActiveTab('account');
                  }}
                />
              </div>
            )}

            {activeTab === 'payments' && (
              <div>
                <h4 style={{ marginTop: 0, marginBottom: '1rem', color: '#333' }}>
                  Payment History & Management
                </h4>
                <ConnectPayments />
              </div>
            )}

            {activeTab === 'payouts' && (
              <div>
                <h4 style={{ marginTop: 0, marginBottom: '1rem', color: '#333' }}>Payouts</h4>
                <ConnectPayouts />
              </div>
            )}

            {activeTab === 'disputes' && (
              <div>
                <h4 style={{ marginTop: 0, marginBottom: '1rem', color: '#333' }}>Disputes</h4>
                <ConnectDisputesList />
              </div>
            )}
          </div>
        </div>
      </div>
    </ConnectComponentsProvider>
  );
}
