/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_WHOAMI_ENABLED: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
