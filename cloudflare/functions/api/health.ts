import { jsonResponse, type Env } from './_lib/http';
import { getBangkokIsoNow } from './_lib/db';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  let dbConnected = false;
  try {
    const row = await env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>();
    dbConnected = row?.ok === 1;
  } catch {
    dbConnected = false;
  }

  return jsonResponse({
    version: '1.0.0-cf',
    status: 'READY',
    platform: 'cloudflare-pages-d1',
    dbConnected,
    serverTime: getBangkokIsoNow(),
  });
};
