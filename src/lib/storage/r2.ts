import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME
  );
}

let cachedClient: S3Client | null = null;

function getR2Client(): S3Client {
  if (!cachedClient) {
    cachedClient = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
      },
    });
  }
  return cachedClient;
}

export async function uploadObjectToR2(params: {
  key: string;
  body: Uint8Array;
  contentType: string;
}): Promise<{ key: string; publicUrl: string | null }> {
  const bucket = process.env.R2_BUCKET_NAME;
  if (!isR2Configured() || !bucket) {
    throw new Error('R2_NOT_CONFIGURED');
  }

  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    })
  );

  const base = process.env.R2_PUBLIC_URL?.replace(/\/$/, '') || null;
  return {
    key: params.key,
    publicUrl: base ? `${base}/${params.key}` : null,
  };
}

export async function createR2SignedDownloadUrl(
  key: string,
  expiresInSeconds = 900
): Promise<string | null> {
  const bucket = process.env.R2_BUCKET_NAME;
  if (!isR2Configured() || !bucket) {
    return null;
  }

  const command = new GetObjectCommand({ Bucket: bucket, Key: key });
  return getSignedUrl(getR2Client(), command, { expiresIn: expiresInSeconds });
}

export interface R2ObjectItem {
  key: string;
  sizeBytes: number;
  lastModified: string | null;
}

/**
 * Lists up to `maxKeys` objects in R2 (uses only 1 Class A op per 1,000 objects)
 * to calculate live storage consumption and detect orphan files.
 */
export async function listR2ObjectsSummary(maxKeys = 1000): Promise<{
  configured: boolean;
  objectCount: number;
  totalBytes: number;
  truncated: boolean;
  objects: R2ObjectItem[];
}> {
  const bucket = process.env.R2_BUCKET_NAME;
  if (!isR2Configured() || !bucket) {
    return { configured: false, objectCount: 0, totalBytes: 0, truncated: false, objects: [] };
  }

  const res = await getR2Client().send(
    new ListObjectsV2Command({
      Bucket: bucket,
      MaxKeys: Math.min(1000, maxKeys),
    })
  );

  const objects: R2ObjectItem[] = (res.Contents || [])
    .filter((obj) => Boolean(obj.Key))
    .map((obj) => ({
      key: obj.Key!,
      sizeBytes: obj.Size ?? 0,
      lastModified: obj.LastModified ? obj.LastModified.toISOString() : null,
    }));

  const totalBytes = objects.reduce((acc, o) => acc + o.sizeBytes, 0);
  return {
    configured: true,
    objectCount: objects.length,
    totalBytes,
    truncated: Boolean(res.IsTruncated),
    objects,
  };
}

export async function deleteR2Objects(keys: string[]): Promise<number> {
  const bucket = process.env.R2_BUCKET_NAME;
  if (!isR2Configured() || !bucket || keys.length === 0) return 0;

  let deleted = 0;
  // S3 DeleteObjects supports up to 1000 keys per batch
  for (let i = 0; i < keys.length; i += 500) {
    const chunk = keys.slice(i, i + 500);
    const res = await getR2Client().send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: {
          Objects: chunk.map((Key) => ({ Key })),
          Quiet: false,
        },
      })
    );
    deleted += res.Deleted?.length ?? 0;
  }
  return deleted;
}
