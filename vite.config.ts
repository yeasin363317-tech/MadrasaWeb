import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Target modern browsers — smaller output, better tree-shaking
    target: 'es2020',
    // Increase limit — supabase-js is legitimately large
    chunkSizeWarningLimit: 600,
    // Enable CSS code splitting — each async chunk gets its own CSS file
    cssCodeSplit: true,
    // Use esbuild minifier (faster, good output)
    minify: 'esbuild',
    rollupOptions: {
      output: {
        // Hashed filenames — enables long-term browser caching
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
        manualChunks(id: string) {
          // ── Vendor chunks ────────────────────────────────────────────────
          // React core — loaded first, long-term cached
          if (id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')) {
            return 'react-core';
          }
          // React Router — navigation layer
          if (id.includes('node_modules/react-router') ||
              id.includes('node_modules/@remix-run/')) {
            return 'react-router';
          }
          // Supabase — large auth/realtime client, shared everywhere
          if (id.includes('node_modules/@supabase/')) {
            return 'supabase';
          }
          // Radix UI primitives — shared UI layer
          if (id.includes('node_modules/@radix-ui/')) {
            return 'radix-ui';
          }
          // Lucide icons — tree-shaken but still benefits from own chunk
          if (id.includes('node_modules/lucide-react/')) {
            return 'lucide';
          }
          // Sonner toasts
          if (id.includes('node_modules/sonner/')) {
            return 'sonner';
          }
          // React Query
          if (id.includes('node_modules/@tanstack/')) {
            return 'react-query';
          }
          // React Hook Form + Zod
          if (id.includes('node_modules/react-hook-form/') ||
              id.includes('node_modules/zod/') ||
              id.includes('node_modules/@hookform/')) {
            return 'forms';
          }
          // ── Admin pages — only loaded on /admin/* routes ─────────────────
          if (id.includes('/pages/admin/')) {
            return 'admin';
          }
          // ── Feature components not on critical path ──────────────────────
          if (id.includes('/components/features/')) {
            return 'features';
          }
        },
      },
      // Tree-shake by marking side-effect-free modules
      treeshake: {
        moduleSideEffects: false,
        propertyReadSideEffects: false,
      },
    },
    // Compress assets inline (uses esbuild)
    assetsInlineLimit: 2048, // inline only tiny assets (<2KB)
  },
  // Optimize deps pre-bundling
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'lucide-react',
      '@supabase/supabase-js',
    ],
    exclude: [
      // Don't pre-bundle admin-only pages
    ],
  },
});
