/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_REACT_APP_API_URL: string;
  readonly VITE_REACT_APP_STRIPE_PUBLIC_KEY: string;
  readonly VITE_HOST_URL: string;
  readonly VITE_WEBPACK_HOST_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
