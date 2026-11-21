const { Storage } = require('@google-cloud/storage');

const SIDECAR_URL = 'http://127.0.0.1:1106';
const storageClient = new Storage({
  credentials: {
    audience: 'replit',
    subject_token_type: 'access_token',
    token_url: `${SIDECAR_URL}/token`,
    type: 'external_account',
    credential_source: {
      url: `${SIDECAR_URL}/credential`,
      format: { type: 'json', subject_token_field_name: 'access_token' },
    },
    universe_domain: 'googleapis.com',
  },
  projectId: '',
});

function getPrivateDirectory() {
  const value = process.env.PRIVATE_OBJECT_DIR;
  if (!value) {
    const error = new Error('storage_not_configured');
    error.code = 'storage_not_configured';
    throw error;
  }
  return value.replace(/\/+$/, '');
}

function parseBucketObjectPath(value) {
  const parts = String(value || '').split('/').filter(Boolean);
  if (parts.length < 2) {
    const error = new Error('storage_path_invalid');
    error.code = 'storage_path_invalid';
    throw error;
  }
  return { bucketName: parts[0], objectName: parts.slice(1).join('/') };
}

function archiveObjectPath(id, contentType = 'video/webm') {
  const extension = contentType === 'video/mp4' ? 'mp4' : 'webm';
  return `/objects/lecture-archives/${id}.${extension}`;
}

function courseFileObjectPath(id) {
  return `/objects/course-files/${id}`;
}

function storagePathForObject(objectPath) {
  if (typeof objectPath !== 'string' || !objectPath.startsWith('/objects/')) {
    const error = new Error('storage_path_invalid');
    error.code = 'storage_path_invalid';
    throw error;
  }
  const relative = objectPath.slice('/objects/'.length);
  if (!relative || relative.split('/').some((part) => !part || part === '.' || part === '..')) {
    const error = new Error('storage_path_invalid');
    error.code = 'storage_path_invalid';
    throw error;
  }
  return `${getPrivateDirectory()}/${relative}`;
}

async function signObjectUrl(objectPath, method, ttlSec = 900) {
  const { bucketName, objectName } = parseBucketObjectPath(storagePathForObject(objectPath));
  const response = await fetch(`${SIDECAR_URL}/object-storage/signed-object-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bucket_name: bucketName,
      object_name: objectName,
      method,
      expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) {
    const error = new Error('storage_sign_failed');
    error.code = 'storage_sign_failed';
    throw error;
  }
  const payload = await response.json();
  if (typeof payload.signed_url !== 'string') {
    const error = new Error('storage_sign_failed');
    error.code = 'storage_sign_failed';
    throw error;
  }
  return payload.signed_url;
}

function getObjectFile(objectPath) {
  const { bucketName, objectName } = parseBucketObjectPath(storagePathForObject(objectPath));
  return storageClient.bucket(bucketName).file(objectName);
}

module.exports = { archiveObjectPath, courseFileObjectPath, getObjectFile, getPrivateDirectory, signObjectUrl };
