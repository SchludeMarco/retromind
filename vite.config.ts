import path from 'path';
import { existsSync, readdirSync } from 'fs';
import { defineConfig, type Plugin } from 'vite';
import type { OutputChunk } from 'rollup';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { execSync } from 'child_process';
import { version } from './package.json';

// The version shown in both apps' settings: "<major>.<PR number>", e.g.
// "2.167", plus the short commit so a build can be matched to a deployment.
// On Vercel the merge commit's message carries the PR number ("… (#167)");
// locally (no PR number) it falls back to the package.json version.
function buildVersion() {
  const git = (cmd: string) => {
    try {
      return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch {
      return '';
    }
  };
  const message = process.env.VERCEL_GIT_COMMIT_MESSAGE || git('git log -1 --format=%s');
  const sha = (process.env.VERCEL_GIT_COMMIT_SHA || git('git rev-parse HEAD')).slice(0, 7);
  const pr = message.match(/\(#(\d+)\)|pull request #(\d+)/);
  const number = pr ? `${version.split('.')[0]}.${pr[1] || pr[2]}` : version;
  return sha ? `${number} (${sha})` : number;
}


// Both apps first bring the saved data up to date (lib/sync.ts, up to a few
// seconds with a Google sign-in) and only then import ./start. Without a hint
// the browser would start downloading the app itself only after that wait, so
// the start chunk, its imports and its CSS are announced in the HTML: they
// download in parallel and run only once the sync is done.
function preloadStart(): Plugin {
  return {
    name: 'retromind-preload-start',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const bundle = ctx.bundle;
        const entry = ctx.chunk;
        if (!bundle || !entry) return;
        const tags: { tag: string; attrs: Record<string, string>; injectTo: 'head' }[] = [];
        const seen = new Set<string>([entry.fileName, ...entry.imports]);
        const visit = (file: string) => {
          if (seen.has(file)) return;
          seen.add(file);
          const chunk = bundle[file];
          if (!chunk || chunk.type !== 'chunk') return;
          tags.push({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: '', href: `/${file}` }, injectTo: 'head' });
          for (const css of chunk.viteMetadata?.importedCss ?? []) {
            if (seen.has(css)) continue;
            seen.add(css);
            tags.push({ tag: 'link', attrs: { rel: 'preload', as: 'style', href: `/${css}` }, injectTo: 'head' });
          }
          chunk.imports.forEach(visit);
        };
        for (const file of entry.dynamicImports) {
          const chunk = bundle[file];
          if (chunk?.type === 'chunk' && chunk.moduleIds.some((id) => /[\\/]start\.tsx$/.test(id))) visit(file);
        }
        return tags;
      },
    },
  };
}

// The preload plan (Marco, 2026-12-20: "ein preload bei RetroMind und den
// damit verbundenen Apps … da mein Handy sonst wirklich schnell überfordert
// ist"). lib/preload.ts fetches, while the start screen is up, every file the
// Zeitreise may need later (its lazy parts, fonts, pictures, sounds) and
// everything the Gaming layer needs, one or two at a time, so opening a part
// or the Gaming layer later comes from the cache instead of loading many files
// at once. The list is written into the page as JSON: file names change with
// every build, so it can't live in a file of its own name.
const PUBLIC_DIR = path.resolve(__dirname, 'public');

/** Files under public/<dir> (recursively) whose name passes `keep`. */
function publicFiles(dir: string, keep: (name: string) => boolean): string[] {
  const root = path.join(PUBLIC_DIR, dir);
  if (!existsSync(root)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const rel = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...publicFiles(rel, keep));
    else if (keep(rel)) out.push(`/${rel}`);
  }
  return out.sort();
}

function preloadPlan(): Plugin {
  return {
    name: 'retromind-preload-plan',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const bundle = ctx.bundle;
        // Only the Zeitreise's page (/index.html) carries the plan.
        if (!bundle || !ctx.chunk || ctx.path !== '/index.html') return;
        /** Every file a page can reach: its scripts (also those loaded later), styles and assets. */
        const reach = (entry: OutputChunk) => {
          const files = new Set<string>();
          const seen = new Set<string>();
          const visit = (name: string) => {
            if (seen.has(name)) return;
            seen.add(name);
            const chunk = bundle[name];
            if (!chunk || chunk.type !== 'chunk') return;
            files.add(chunk.fileName);
            chunk.viteMetadata?.importedCss.forEach((f) => files.add(f));
            chunk.viteMetadata?.importedAssets.forEach((f) => files.add(f));
            chunk.imports.forEach(visit);
            chunk.dynamicImports.forEach(visit);
          };
          visit(entry.fileName);
          // Browsers that run RetroMind all take woff2; the .woff copies are only a fallback.
          return [...files].filter((f) => !f.endsWith('.woff') && !f.endsWith('.map'));
        };
        const order = (f: string) => (f.endsWith('.js') ? 0 : f.endsWith('.css') ? 1 : 2);
        const sorted = (files: string[]) => files.sort((a, b) => order(a) - order(b) || a.localeCompare(b)).map((f) => `/${f}`);
        const main = reach(ctx.chunk);
        const gamingEntry = Object.values(bundle).find(
          (c): c is OutputChunk => c.type === 'chunk' && c.isEntry && /[\\/]gaming[\\/]index\.html$/.test(c.facadeModuleId || '')
        );
        const inMain = new Set(main);
        const gaming = gamingEntry ? reach(gamingEntry).filter((f) => !inMain.has(f)) : [];
        const plan = {
          retromind: [
            ...sorted(main),
            ...publicFiles('', (f) => /^[\w-]+\.webp$/.test(f)),
            ...publicFiles('audio/train', (f) => f.endsWith('.mp3')),
            ...publicFiles('audio/voice', (f) => f.endsWith('.mp3')),
          ],
          gaming: [
            ...sorted(gaming),
            // Its pictures and the hall's sound; of the guide only the small previews.
            ...publicFiles('gaming', (f) => /\.(webp|mp3|wav)$/.test(f) && (!f.startsWith('gaming/guide/') || f.endsWith('-thumb.webp'))),
          ],
        };
        return [
          {
            tag: 'script',
            attrs: { type: 'application/json', id: 'rm-preload-plan' },
            children: JSON.stringify(plan).replace(/</g, '\\u003c'),
            injectTo: 'body',
          },
        ];
      },
    },
  };
}

// The Gemini API key is NOT exposed to the client anymore — all AI calls go
// through the serverless functions in /api (see api/gemini.js). For local
// development of those functions run `vercel dev` instead of `vite dev`.
export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  plugins: [react(), tailwindcss(), preloadStart(), preloadPlan()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    // Three pages: the RetroMind journey at /, the Gaming edition at /gaming/
    // and the admin area (usage numbers, only for Marco) at /admin/.
    // (The Zeitachse is its own app since 2026-12-11: RetroMind Timetravel.)
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        gaming: path.resolve(__dirname, 'gaming/index.html'),
        admin: path.resolve(__dirname, 'admin/index.html'),
      },
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(buildVersion()),
  },
});
