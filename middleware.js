// Usuario y contraseña OPCIONALES para todo el sitio. Se activa al capturar DASH_USER y DASH_PASS en Vercel.
// - Sin DASH_USER y DASH_PASS: el sitio queda abierto (o protegido solo por la configuración de Vercel).
// - Con ambas variables: se piden usuario y contraseña en páginas y /api.
import { next } from '@vercel/functions';
import { timingSafeEqual, createHash } from 'node:crypto';

export const config = { runtime: 'nodejs' };

const igual = (a, b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());

export default function middleware(request) {
  const user = process.env.DASH_USER, pass = process.env.DASH_PASS;
  if (!user || !pass) return next();

  const auth = request.headers.get('authorization') || '';
  if (auth.startsWith('Basic ')) {
    const texto = Buffer.from(auth.slice(6), 'base64').toString('utf8');
    const i = texto.indexOf(':');
    if (i >= 0) {
      const usuarioOk = igual(texto.slice(0, i), user);   // se evalúan ambos para no revelar cuál falló
      const claveOk = igual(texto.slice(i + 1), pass);
      if (usuarioOk && claveOk) return next();
    }
  }
  return new Response('Acceso restringido', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Tablero RealCity", charset="UTF-8"', 'Cache-Control': 'no-store' },
  });
}
