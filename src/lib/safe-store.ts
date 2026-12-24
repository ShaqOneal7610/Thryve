/**
 * Saved data that can't be lost by accident. The storage is passed in, so this file runs
 * under `node --test`; `local-store.ts` connects it to the phone's storage.
 *
 * - "Nothing saved yet" and "couldn't open it" are different answers.
 * - After a failed load nothing is written to that key until it loads again, or until
 *   `startFresh` has made sure a copy of the old text is kept.
 * - Text that can't be read is copied to `<key>:backup`. Copies are never changed or deleted.
 */

export type StringStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

/** `unreadable`: there is text, but it makes no sense. `storage`: the phone couldn't read it. */
export type FailReason = 'unreadable' | 'storage';

export type LoadResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'empty' }
  | { status: 'failed'; reason: FailReason };

type Options = {
  /**
   * What the value under a key must look like. These keys hold the person's own data, so a
   * failed load blocks saving. Other keys (small notes the app can rebuild) only need
   * valid JSON; once a copy of the unreadable text is kept, they can be saved again.
   */
  checks?: Record<string, (value: unknown) => boolean>;
};

export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Saved fields over the defaults. A missing or null field gets its default (unless null is
 * the default), and fields this version doesn't know are kept.
 */
export function fillDefaults<T extends object>(defaults: T, saved: Partial<T>): T {
  const filled = { ...defaults, ...saved };
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    filled[key] = saved[key] ?? defaults[key];
  }
  return filled;
}

export type SafeStore = ReturnType<typeof createSafeStore>;

export function createSafeStore(storage: StringStorage, { checks = {} }: Options = {}) {
  let failures: ReadonlyMap<string, FailReason> = new Map();
  const listeners = new Set<() => void>();

  const setFailure = (key: string, reason: FailReason | null) => {
    if ((failures.get(key) ?? null) === reason) return;
    const next = new Map(failures);
    if (reason) next.set(key, reason);
    else next.delete(key);
    failures = next;
    listeners.forEach((listener) => listener());
  };

  // One job at a time per key: saves land in order, and a save waits for a running load.
  const queues = new Map<string, Promise<unknown>>();
  const enqueue = <T>(key: string, job: () => Promise<T>): Promise<T> => {
    const next = (queues.get(key) ?? Promise.resolve()).then(job);
    queues.set(
      key,
      next.catch(() => {})
    );
    return next;
  };

  /** Keeps a copy of `raw` and reads it back. An earlier, different copy stays as it is. */
  const keepCopy = async (key: string, raw: string): Promise<boolean> => {
    try {
      for (let count = 1; ; count += 1) {
        const copyKey = count === 1 ? `${key}:backup` : `${key}:backup:${count}`;
        const existing = await storage.getItem(copyKey);
        if (existing === raw) return true;
        if (existing) continue;
        await storage.setItem(copyKey, raw);
        return (await storage.getItem(copyKey)) === raw;
      }
    } catch {
      return false;
    }
  };

  const parse = (key: string, raw: string): { value: unknown } | null => {
    try {
      const value: unknown = JSON.parse(raw);
      const check = checks[key];
      return !check || check(value) ? { value } : null;
    } catch {
      return null;
    }
  };

  const loadSaved = <T>(key: string): Promise<LoadResult<T>> =>
    enqueue(key, async (): Promise<LoadResult<T>> => {
      let raw: string | null;
      try {
        raw = await storage.getItem(key);
      } catch {
        setFailure(key, 'storage');
        return { status: 'failed', reason: 'storage' };
      }
      if (!raw) {
        setFailure(key, null);
        return { status: 'empty' };
      }
      const parsed = parse(key, raw);
      if (parsed) {
        setFailure(key, null);
        return { status: 'ok', value: parsed.value as T };
      }
      const copied = await keepCopy(key, raw);
      setFailure(key, copied && !checks[key] ? null : 'unreadable');
      return { status: 'failed', reason: 'unreadable' };
    });

  return {
    loadSaved,

    /** The saved value, or null when there is none or it couldn't be opened. */
    loadJson: async <T>(key: string): Promise<T | null> => {
      const result = await loadSaved<T>(key);
      return result.status === 'ok' ? result.value : null;
    },

    /** Never throws. Does nothing while the key's old data couldn't be opened. */
    saveJson: async (key: string, value: unknown): Promise<void> => {
      try {
        const text = JSON.stringify(value);
        if (text === undefined) return;
        await enqueue(key, async () => {
          if (!failures.has(key)) await storage.setItem(key, text);
        });
      } catch {
        // Losing one save should never crash the app: the next change will try again.
      }
    },

    /**
     * Lets a key that couldn't be read start empty, once a copy of its text is safely kept.
     * Returns false, and changes nothing, when that can't be confirmed or when the data
     * turns out to be readable after all (trying again will open it).
     */
    startFresh: (key: string): Promise<boolean> =>
      enqueue(key, async () => {
        if (!failures.has(key)) return true;
        try {
          const raw = await storage.getItem(key);
          if (raw) {
            if (parse(key, raw)) return false;
            if (!(await keepCopy(key, raw))) return false;
            // Empty text counts as nothing saved, so a restart from here starts fresh too.
            await storage.setItem(key, '');
          }
          setFailure(key, null);
          return true;
        } catch {
          return false;
        }
      }),

    /** Keys whose last load failed, with the reason. The same object until it changes. */
    failedKeys: () => failures,

    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
