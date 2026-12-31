#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = path.join(root, '.env');
const supported = new Map([
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['webp', 'image/webp'],
  ['gif', 'image/gif'],
]);

function help() {
  return [
    'Usage: node upload.mjs <image-path> [--dry-run] [--prefix <prefix>]',
    '',
    'Uploads one local PNG/JPEG/WebP/GIF image to the configured Upyun CDN.',
    'The default prefix is taken from UPYUN_PREFIX (default: moments).',
    'Credentials are read from the skill-local .env and are never printed.',
  ].join('\n');
}

function parseArgs(argv) {
  const result = { files: [], flags: {} };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') result.help = true;
    else if (arg === '--dry-run') result.flags.dryRun = true;
    else if (arg.startsWith('--')) {
      const key = arg.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) throw new Error(`参数 ${arg} 缺少值`);
      result.flags[key] = value;
      i += 1;
    } else result.files.push(arg);
  }
  return result;
}

function parseEnv(text) {
  const values = {};
  for (const raw of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const at = line.indexOf('=');
    if (at < 1) continue;
    const key = line.slice(0, at).trim();
    let value = line.slice(at + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

function stripSlashes(value) {
  return String(value || '').replace(/^\/+|\/+$/g, '');
}

function normalizeDomain(value) {
  return String(value || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/g, '');
}

function encodedKey(key) {
  return key.split('/').map(encodeURIComponent).join('/');
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function hmac(key, value, encoding = undefined) {
  return crypto.createHmac('sha256', key).update(value).digest(encoding);
}

function awsEncode(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

function encodeS3Path(value) {
  return value.split('/').map(awsEncode).join('/');
}

function createS3Authorization({ bucket, operator, password, region, contentType, key, body }) {
  const host = 's3.api.upyun.com';
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body);
  const headers = {
    'content-type': contentType,
    host,
    'x-amz-acl': 'public-read',
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  const names = Object.keys(headers).sort();
  const canonicalHeaders = names.map((name) => `${name}:${String(headers[name]).trim().replace(/\s+/g, ' ')}\n`).join('');
  const signedHeaders = names.join(';');
  const canonicalUri = `/${bucket}/${encodeS3Path(key)}`;
  const canonicalRequest = ['PUT', canonicalUri, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const scope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');
  const signingKey = hmac(hmac(hmac(hmac(`AWS4${password}`, dateStamp), region), 's3'), 'aws4_request');
  const signature = hmac(signingKey, stringToSign, 'hex');
  const requestHeaders = {
    Authorization: `AWS4-HMAC-SHA256 Credential=${operator}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    'Content-Type': contentType,
    'x-amz-acl': 'public-read',
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  return { canonicalUri, requestHeaders };
}

function safeError(error, secrets) {
  let message = error instanceof Error ? error.message : String(error || '未知错误');
  for (const secret of secrets) {
    if (secret) message = message.split(secret).join('[redacted]');
  }
  return message.trim().slice(0, 800) || '未知错误';
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(help() + '\n');
    return;
  }
  if (!fs.existsSync(configPath)) throw new Error('配置缺失：请在 skills/image_cdn_upload/.env 中填写上传配置');
  const env = parseEnv(fs.readFileSync(configPath, 'utf8'));
  const secrets = [env.UPYUN_OPERATOR, env.UPYUN_PASSWORD].filter(Boolean);
  try {
    const bucket = env.UPYUN_BUCKET;
    const operator = env.UPYUN_OPERATOR;
    const password = env.UPYUN_PASSWORD;
    if (!bucket || !operator || !password) throw new Error('又拍云上传配置不完整');

    const inputArg = args.files[0];
    if (!inputArg) throw new Error('缺少图片路径：请传入一张本地图片');
    if (args.files.length > 1) throw new Error('一次只上传一张图片');
    const inputFile = path.resolve(inputArg);
    const stat = await fsp.stat(inputFile);
    if (!stat.isFile()) throw new Error('指定路径不是文件');
    if (!stat.size) throw new Error('图片文件为空');

    const sourceExt = path.extname(inputFile).slice(1).toLowerCase();
    const contentType = supported.get(sourceExt);
    if (!contentType) throw new Error('仅支持 png、jpg、jpeg、webp、gif 图片');
    const ext = sourceExt === 'jpeg' ? 'jpg' : sourceExt;
    const domain = normalizeDomain(env.UPYUN_DOMAIN);
    if (!domain) throw new Error('缺少 UPYUN_DOMAIN：请填写自己的公开访问域名');
    const prefix = stripSlashes(args.flags.prefix ?? env.UPYUN_PREFIX ?? 'moments');
    const key = `${prefix ? `${prefix}/` : ''}${Date.now()}-${crypto.randomUUID().replaceAll('-', '').slice(0, 10)}.${ext}`;
    const encoded = encodedKey(key);
    const url = `https://${domain}/${encoded}`;

    if (args.flags.dryRun) {
      process.stdout.write(JSON.stringify({
        success: true,
        dry_run: true,
        data: { url, key },
        file: path.basename(inputFile),
        contentType,
        bytes: stat.size,
      }, null, 2) + '\n');
      return;
    }

    const body = await fsp.readFile(inputFile);
    const { canonicalUri, requestHeaders } = createS3Authorization({
      bucket,
      operator,
      password,
      region: env.UPYUN_S3_REGION || 'auto',
      contentType,
      key,
      body,
    });
    const response = await fetch(`https://s3.api.upyun.com${canonicalUri}`, {
      method: 'PUT',
      headers: requestHeaders,
      body,
      signal: AbortSignal.timeout(120000),
    });
    const responseText = await response.text();
    if (!response.ok) {
      throw new Error(`又拍云上传失败（HTTP ${response.status}）：${responseText.replaceAll(operator, '[redacted]').replaceAll(password, '[redacted]').trim().slice(0, 600) || response.statusText}`);
    }
    process.stdout.write(JSON.stringify({
      success: true,
      data: { url, key },
      contentType,
      bytes: stat.size,
    }, null, 2) + '\n');
  } catch (error) {
    process.stdout.write(JSON.stringify({ success: false, message: safeError(error, secrets) }, null, 2) + '\n');
    process.exitCode = 1;
  }
}

main().catch((error) => {
  process.stdout.write(JSON.stringify({ success: false, message: safeError(error, []) }, null, 2) + '\n');
  process.exitCode = 1;
});
