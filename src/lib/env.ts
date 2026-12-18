export type AppEnvironment = 'production' | 'development' | 'local';

/**
 * Resolves the active deployment environment cleanly across Local, Vercel Preview (dev),
 * and Vercel Production (main).
 */
export function getAppEnv(): AppEnvironment {
  const explicit = process.env.NEXT_PUBLIC_APP_ENV?.toLowerCase();
  if (explicit === 'production' || explicit === 'development' || explicit === 'local') {
    return explicit;
  }

  const vercelEnv = process.env.VERCEL_ENV?.toLowerCase();
  if (vercelEnv === 'production') return 'production';
  if (vercelEnv === 'preview') return 'development';

  return process.env.NODE_ENV === 'production' ? 'production' : 'local';
}

export function isProductionEnv(): boolean {
  return getAppEnv() === 'production';
}

export function shouldSeedSampleData(): boolean {
  if (process.env.SEED_SAMPLE_DATA === 'false') return false;
  if (process.env.SEED_SAMPLE_DATA === 'true') return true;
  if (process.env.VERCEL_ENV === 'preview') return true;
  return process.env.NODE_ENV !== 'production';
}
