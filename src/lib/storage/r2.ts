import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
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
