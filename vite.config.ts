import path from 'path';
import { readFileSync } from 'fs';
import { defineConfig, type Plugin } from 'vite';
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

// The newest What's New entry, so the start can light its dot without loading
// the whole changelog and its translations (lib/newsSeen.ts).
function newestNews(): string {
  const changelog = readFileSync(path.resolve(__dirname, 'CHANGELOG.md'), 'utf8');
  const titles = [...changelog.matchAll(/^- \*\*([\s\S]+?)\*\*/gm)].map((m) => m[1].replace(/\s+/g, ' ').trim());
  // Entries that only concern the repository are hidden in the app (lib/whatsNew.ts).
  return titles.find((t) => !/^(Dokumentation|Entwicklung)\b/.test(t)) ?? '';
}

// "Was ist neu?" ships the newest entries only: the whole CHANGELOG was over
// 270 kB, longer than anyone scrolls. Everything stays in the file itself.
const NEWS_IN_APP = 80;
function recentNews(): Plugin {
  return {
    name: 'retromind-recent-news',
    enforce: 'pre',
    load(id) {
      if (!/CHANGELOG\.md\?raw$/.test(id)) return;
      const file = id.replace(/\?raw$/, '');
      this.addWatchFile(file);
      const text = readFileSync(file, 'utf8');
      const starts = [...text.matchAll(/^- /gm)].map((m) => m.index);
      return `export default ${JSON.stringify(starts.length > NEWS_IN_APP ? text.slice(0, starts[NEWS_IN_APP]) : text)}`;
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
  plugins: [recentNews(), react(), tailwindcss(), preloadStart()],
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
    __NEWEST_NEWS__: JSON.stringify(newestNews()),
  },
});
