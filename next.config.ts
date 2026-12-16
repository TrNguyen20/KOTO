import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function createNextConfig(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;
  const isStaticExport = process.env.NEXT_OUTPUT_MODE === 'export';

  return {
    output: isStaticExport ? 'export' : 'standalone',
    distDir: isDev ? '.next-dev' : '.next',
    reactStrictMode: true,
    eslint: {
      ignoreDuringBuilds: true,
    },
    typescript: {
      ignoreBuildErrors: true,
    },
    // Allow access to remote image placeholder.
    images: {
      unoptimized: true,
      remotePatterns: [
        {
          protocol: 'https',
          hostname: 'picsum.photos',
          port: '',
          pathname: '/**', // This allows any path under the hostname
        },
        {
          protocol: 'https',
          hostname: 'lh3.googleusercontent.com',
          port: '',
          pathname: '/**',
        },
      ],
    },
    outputFileTracingExcludes: {
      '*': [
        '**/*.map',
        '**/*.d.ts',
        '**/node_modules/firebase-tools/**',
        '**/node_modules/@firebase/rules-unit-testing/**',
        '**/node_modules/eslint/**',
        '**/node_modules/eslint-config-next/**',
        '**/node_modules/typescript/**',
        '**/node_modules/@firebase/eslint-plugin-security-rules/**',
        '**/node_modules/@tailwindcss/**',
        '**/node_modules/@types/**',
        '**/node_modules/sharp/**',
        '**/node_modules/@img/**',
        '**/node_modules/react-dom/cjs/*.development.js',
        '**/node_modules/next/dist/build/webpack/**',
        '**/node_modules/next/dist/build/babel/**',
        '**/node_modules/next/dist/compiled/webpack/**',
        '**/node_modules/next/dist/compiled/react-refresh/**',
        '**/node_modules/next/dist/compiled/amphtml-validator/**',
        '**/node_modules/next/dist/compiled/next-devtools/**',
        '**/node_modules/next/dist/compiled/edge-runtime/**',
        '**/node_modules/next/dist/compiled/@edge-runtime/primitives/**',
        '**/node_modules/next/dist/compiled/next-server/*-turbo*.runtime.*',
        '**/node_modules/next/dist/compiled/next-server/*-experimental*.runtime.*',
        '**/node_modules/next/dist/compiled/next-server/**/*.dev.js',
        '**/node_modules/next/dist/compiled/terser/**',
        '**/node_modules/next/dist/compiled/cssnano-simple/**',
        '**/node_modules/next/dist/compiled/@ampproject/**',
        '**/node_modules/caniuse-lite/**',
        '**/.next-dev/**',
        '**/.playwright-cli/**',
        '**/.aistudio/**',
        '**/out/**',
        '**/design/**',
        '**/scripts/**',
        '**/tests/**',
        '**/content/**',
      ],
    },
    productionBrowserSourceMaps: false,
    experimental: {
      devtoolSegmentExplorer: false,
      optimizePackageImports: ['lucide-react', 'motion'],
      cpus: 1,
      memoryBasedWorkersCount: false,
      webpackBuildWorker: false,
      webpackMemoryOptimizations: true,
      parallelServerBuildTraces: false,
      preloadEntriesOnStart: false,
    },
    webpack: (config) => {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      if (isDev && process.env.DISABLE_HMR === 'true') {
        config.watchOptions = {
          ignored: /.*/,
        };
      }
      if (!isDev) {
        config.parallelism = 1;
        config.cache = false;
      }
      return config;
    },
  };
}
