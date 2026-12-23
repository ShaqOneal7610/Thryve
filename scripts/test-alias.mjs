// Lets `node --test` run app code: resolves the "@/..." alias and leaves out file endings.
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = new URL('../src/', import.meta.url);
const ENDINGS = ['', '.ts', '.tsx', '/index.ts'];

registerHooks({
  resolve(specifier, context, next) {
    const url = specifier.startsWith('@/')
      ? new URL(specifier.slice(2), SRC)
      : specifier.startsWith('.') && context.parentURL
        ? new URL(specifier, context.parentURL)
        : null;
    if (url && !url.pathname.includes('/node_modules/')) {
      for (const ending of ENDINGS) {
        const path = fileURLToPath(url) + ending;
        if (/\.[mc]?[jt]sx?$/.test(path) && existsSync(path)) {
          return next(pathToFileURL(path).href, context);
        }
      }
    }
    return next(specifier, context);
  },
});
