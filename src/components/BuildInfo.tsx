export default function BuildInfo() {
  const buildId = import.meta.env.VITE_BUILD_ID || 'N/A';
  const appVersion = import.meta.env.VITE_APP_VERSION || 'N/A';

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        right: 0,
        padding: '8px 12px',
        background: '#f0f0f0',
        fontSize: '13px',
        zIndex: 1000,
        opacity: 0.8,
        borderTopLeftRadius: '4px',
        lineHeight: '1.3',
      }}
    >
      <div>Build: {buildId}</div>
      <div>
        Commit:{' '}
        <a
          href={`https://github.com/kipusystems/kipu-payments/commit/${appVersion}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {appVersion.substring(0, 7)}
        </a>
      </div>
    </div>
  );
}
