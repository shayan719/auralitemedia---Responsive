import { createHash, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import worker from '../../dist/server/index.js';

const digest = value => createHash('sha256').update(value).digest();
function administrator(request) {
  const secret = process.env.AURALITE_ADMIN_PASSWORD;
  const authorization = request.headers.get('authorization') || '';
  if (!secret || !authorization.startsWith('Basic ')) return false;
  const supplied = Buffer.from(authorization.slice(6), 'base64').toString('utf8');
  return timingSafeEqual(digest(supplied), digest('admin:' + secret));
}

export function bucketAdapter(store) {
  return {
    async get(key) {
      const record = await store.getWithMetadata(key, { type: 'json' });
      return record && { etag: record.etag, json: async () => record.data };
    },
    async put(key, value, options = {}) {
      const condition = options.onlyIf || {};
      const result = await store.set(key, value, {
        metadata: options.customMetadata || {},
        ...(condition.etagMatches ? { onlyIfMatch: condition.etagMatches } : {}),
        ...(condition.etagDoesNotMatch ? { onlyIfNew: true } : {})
      });
      return result.modified ? result : null;
    },
    async list({ prefix, cursor, limit = 200, include = [] }) {
      const result = await store.list({ prefix });
      const ordered = result.blobs.map(b => b.key).sort().filter(key => !cursor || key > cursor);
      const keys = ordered.slice(0, limit);
      const objects = await Promise.all(keys.map(async key => ({
        key,
        customMetadata: include.includes('customMetadata') ? (await store.getMetadata(key))?.metadata : {}
      })));
      return { objects: objects.filter(o => o.customMetadata), truncated: ordered.length > limit, cursor: keys.at(-1) };
    }
  };
}

export default async function handler(request) {
  const url = new URL(request.url);
  const slug=process.env.AURALITE_ADMIN_SLUG || 'dashboard';
  const privateHeaders={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'same-origin'};
  if(slug!=='dashboard'&&!/^studio-[a-z0-9-]{8,64}$/.test(slug))return new Response('Invalid administrator route configuration.',{status:503,headers:privateHeaders});
  const first=url.pathname.split('/')[1];
  if(slug!=='dashboard' && first==='dashboard')return new Response('Page not found',{status:404,headers:privateHeaders});
  const adminRoute=first===slug;
  const authenticated = adminRoute && administrator(request);
  if (adminRoute && !authenticated) {
    if (!process.env.AURALITE_ADMIN_PASSWORD) return new Response('Unavailable', { status: 503, headers:privateHeaders });
    return new Response('Agency administrator sign-in required.', {
      status: 401, headers: { ...privateHeaders, 'WWW-Authenticate': 'Basic realm="Auralite Media", charset="UTF-8"', 'Cache-Control': 'no-store' }
    });
  }
  const storage = getStore({ name: 'auralite-studio', consistency: 'strong' });
  const env={BUCKET:bucketAdapter(storage),externalOwner:authenticated};
  if(!adminRoute)return worker.fetch(request,env);
  url.pathname='/dashboard'+url.pathname.slice(slug.length+1);
  const response=await worker.fetch(new Request(url,request),env);
  const headers=new Headers(response.headers);
  for(const [k,v] of Object.entries(privateHeaders))headers.set(k,v);
  if(headers.has('location')){
    const location=new URL(headers.get('location'),url);
    if(location.origin===url.origin)location.pathname=location.pathname.replace(/^\/dashboard(?=\/|$)/,'/'+slug);
    headers.set('location',location.href);
  }
  if(slug!=='dashboard' && headers.get('content-type')?.includes('text/html')){
    const html=(await response.text()).replace(/(href|action)="\/dashboard\//g,'$1="/'+slug+'/');
    return new Response(html,{status:response.status,headers});
  }
  return new Response(response.body,{status:response.status,headers});
}

export const config = { path: '/*' };
