/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_RECAPTCHA_SITE_KEY?: string;
  readonly VITE_APPCHECK_PROVIDER?: 'v3' | 'enterprise';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
