import './App.css';
import BuildInfo from './components/BuildInfo';

function App() {
  // Get host URLs from environment variables with fallback defaults
  const viteHostUrl = import.meta.env.VITE_HOST_URL || 'https://localhost:3001';
  const webpackHostUrl = import.meta.env.VITE_WEBPACK_HOST_URL || 'https://localhost:3002';

  const containerStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: '2rem',
    fontFamily: 'Arial, sans-serif',
    backgroundColor: '#f5f5f5',
  };

  const titleStyle: React.CSSProperties = {
    fontSize: '2.5rem',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '1rem',
    textAlign: 'center',
  };

  const subtitleStyle: React.CSSProperties = {
    fontSize: '1.2rem',
    color: '#666',
    marginBottom: '3rem',
    textAlign: 'center',
    maxWidth: '600px',
  };

  const linksContainerStyle: React.CSSProperties = {
    display: 'flex',
    gap: '2rem',
    flexWrap: 'wrap',
    justifyContent: 'center',
  };

  const linkCardStyle: React.CSSProperties = {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '2rem',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
    textDecoration: 'none',
    color: 'inherit',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
    minWidth: '250px',
    textAlign: 'center',
    border: '2px solid transparent',
  };

  const linkTitleStyle: React.CSSProperties = {
    fontSize: '1.5rem',
    fontWeight: '600',
    color: '#007bff',
    marginBottom: '0.5rem',
  };

  const linkDescriptionStyle: React.CSSProperties = {
    fontSize: '1rem',
    color: '#666',
    lineHeight: '1.5',
  };

  const handleLinkHover = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = e.currentTarget;
    target.style.transform = 'translateY(-4px)';
    target.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.15)';
    target.style.borderColor = '#007bff';
  };

  const handleLinkLeave = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = e.currentTarget;
    target.style.transform = 'translateY(0)';
    target.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
    target.style.borderColor = 'transparent';
  };

  return (
    <div style={containerStyle}>
      <h1 style={titleStyle}>🏦 Kipu Payments Modules</h1>

      <p style={subtitleStyle}>
        This is the remote module application that provides payment components. Choose a host
        application below to see the modules in action.
      </p>

      <div style={linksContainerStyle}>
        <a
          href={viteHostUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={linkCardStyle}
          onMouseEnter={handleLinkHover}
          onMouseLeave={handleLinkLeave}
        >
          <div style={linkTitleStyle}>⚡ Vite Host</div>
          <div style={linkDescriptionStyle}>
            Modern Vite-based host application with fast HMR and modern tooling.
            <br />
            <small style={{ color: '#999' }}>{viteHostUrl}</small>
          </div>
        </a>

        <a
          href={webpackHostUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={linkCardStyle}
          onMouseEnter={handleLinkHover}
          onMouseLeave={handleLinkLeave}
        >
          <div style={linkTitleStyle}>📦 Webpack Host</div>
          <div style={linkDescriptionStyle}>
            Traditional webpack-based host application with proven stability.
            <br />
            <small style={{ color: '#999' }}>{webpackHostUrl}</small>
          </div>
        </a>
      </div>

      <div style={{ marginTop: '3rem', fontSize: '0.9rem', color: '#999', textAlign: 'center' }}>
        <p>
          💡 <strong>Note:</strong> This application serves as a module federation remote. The
          components are consumed by the host applications above.
        </p>
        <p>
          Environment variables: <code>VITE_HOST_URL</code> and <code>VITE_WEBPACK_HOST_URL</code>
        </p>
      </div>
      <BuildInfo />
    </div>
  );
}

export default App;
