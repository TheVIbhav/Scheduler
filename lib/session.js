import crypto from 'node:crypto';

const sign = (v) => {
  if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET is not set');
  return crypto.createHmac('sha256', process.env.SESSION_SECRET).update(v).digest('hex');
};

export function makeSession(email) {
  const body = Buffer.from(JSON.stringify({ email, exp: Date.now() + 180 * 864e5 })).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function isSignedIn(request) {
  const [body, mac] = (request.cookies.get('session')?.value || '').split('.');
  if (!body || !mac) return false;
  const want = sign(body);
  if (mac.length !== want.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(want))) return false;
  const { email, exp } = JSON.parse(Buffer.from(body, 'base64url'));
  return email === process.env.ALLOWED_EMAIL && exp > Date.now();
}
