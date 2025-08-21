import React, { useState } from 'react';
import DisplayMessage from '../DisplayMessage/DisplayMessage';

interface TerminalPaymentFormProps {
  getToken: () => Promise<string>;
  onSuccess?: (status: string) => void;
  onError?: (error: string) => void;
}

export default function TerminalPaymentForm({
  getToken,
  onSuccess,
  onError,
}: TerminalPaymentFormProps) {
  const [amount, setAmount] = useState<string>('');
  const [accountId, setAccountId] = useState<string>('acct_1R9RrNAEAOP1emrG');
  const [terminalId, setTerminalId] = useState<string>('tmr_FtnigBLPg5J1M9');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const token = await getToken();
      if (!token) {
        console.warn('Token not available');
        return;
      }
      const response = await fetch(
        `${import.meta.env.VITE_REACT_APP_API_URL}/api/Payment/create-terminal-payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            amount: parseFloat(amount),
            accountId,
            terminalId,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to process payment');
      }

      onSuccess?.(data.data.status);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '500px', margin: '2rem auto', padding: '0 1rem' }}>
      {error && <DisplayMessage type="error" showText={error} />}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="amount" style={{ display: 'block', marginBottom: '0.5rem' }}>
            Amount
          </label>
          <input
            id="amount"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            min="0.50"
            step="0.01"
            style={{
              width: '100%',
              padding: '0.5rem',
              borderRadius: '4px',
              border: '1px solid #ccc',
            }}
          />
          <small style={{ color: '#666' }}>Minimum amount: $0.50</small>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="accountId" style={{ display: 'block', marginBottom: '0.5rem' }}>
            Account ID
          </label>
          <input
            id="accountId"
            type="text"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            required
            style={{
              width: '100%',
              padding: '0.5rem',
              borderRadius: '4px',
              border: '1px solid #ccc',
            }}
          />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="terminalId" style={{ display: 'block', marginBottom: '0.5rem' }}>
            Terminal ID
          </label>
          <input
            id="terminalId"
            type="text"
            value={terminalId}
            onChange={(e) => setTerminalId(e.target.value)}
            required
            style={{
              width: '100%',
              padding: '0.5rem',
              borderRadius: '4px',
              border: '1px solid #ccc',
            }}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '0.75rem',
            backgroundColor: '#1976d2',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? 'Processing...' : 'Process Payment'}
        </button>
      </form>
    </div>
  );
}
