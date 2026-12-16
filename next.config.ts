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
        '.next-dev/**',
        '.playwright-cli/**',
        '.aistudio/**',
        '.tmp-i18n/**',
        'out/**',
        'design/**',
        'scripts/**',
        'tests/**',
        'content/**',
        'public/**',
        'node_modules/{firebase-tools,@firebase/rules-unit-testing,@firebase/eslint-plugin-security-rules,eslint,eslint-config-next,typescript,@tailwindcss,@types,sharp,@img,caniuse-lite}/**',
        'node_modules/next/dist/compiled/{webpack,react-refresh,amphtml-validator,terser,cssnano-simple,babel-packages,browserslist,postcss-preset-env}/**',
        'node_modules/next/dist/build/{webpack,webpack-config*,webpack-config-rules,babel,polyfills,static-paths,segment-config,analysis,swc,templates,flying-shuttle}/**',
        'node_modules/next/dist/server/dev/{hot-reloader-webpack,hot-reloader-turbopack,next-dev-server,hot-middleware,static-paths-worker,middleware-turbopack,middleware-webpack,on-demand-entry-handler,turbopack-utils}.js',
        'node_modules/next/dist/compiled/next-server/{*-turbo*,*-experimental*,**/*.dev.js}',
        'node_modules/react-dom/cjs/*.development.js',
        '**/*.{map,d.ts}',
      ],
    },
    productionBrowserSourceMaps: false,
    experimental: {
      devtoolSegmentExplorer: false,
      optimizePackageImports: ['lucide-react', 'motion'],
      cpus: 2,
      webpackBuildWorker: false,
      webpackMemoryOptimizations: true,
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
        config.cache = false;
      }
      return config;
    },
  };
}
