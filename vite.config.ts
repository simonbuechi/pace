import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * Stamps dist/sw.js with a content-based cache version and precaches
 * all emitted production assets so Pace Amigo works 100% offline.
 */
function pwaServiceWorkerPlugin(): Plugin {
  return {
    name: 'pace-pwa-sw-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const assetsDir = path.join(distDir, 'assets');
      const emittedAssets: string[] = [];

      if (fs.existsSync(assetsDir)) {
        for (const file of fs.readdirSync(assetsDir)) {
          if (!file.endsWith('.map')) {
            emittedAssets.push(`/assets/${file}`);
          }
        }
      }

      const soundsDir = path.join(distDir, 'sounds');
      const emittedSounds: string[] = [];

      if (fs.existsSync(soundsDir)) {
        for (const file of fs.readdirSync(soundsDir)) {
          if (file.endsWith('.wav')) {
            emittedSounds.push(`/sounds/${file}`);
          }
        }
      }

      const precacheList = [
        '/',
        '/index.html',
        '/manifest.json',
        '/logo.jpg',
        '/icons/icon-192.png',
        '/icons/icon-512.png',
        '/icons/icon-maskable-512.png',
        '/icons/apple-touch-icon.png',
        ...emittedAssets,
        ...emittedSounds,
      ];

      const hasher = crypto.createHash('sha256');
      for (const urlPath of precacheList) {
        hasher.update(urlPath);
        const diskPath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath.slice(1));
        if (fs.existsSync(diskPath) && fs.statSync(diskPath).isFile()) {
          hasher.update(fs.readFileSync(diskPath));
        }
      }
      const versionHash = hasher.digest('hex').slice(0, 12);

      let swContent = fs.readFileSync(swPath, 'utf-8');
      swContent = swContent.replace('__PACE_CACHE_VERSION__', versionHash);
      swContent = swContent.replace(
        /const PRECACHE_URLS = \[[\s\S]*?\];/,
        `const PRECACHE_URLS = ${JSON.stringify(precacheList, null, 2)};`
      );

      fs.writeFileSync(swPath, swContent, 'utf-8');
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), pwaServiceWorkerPlugin()],
});
