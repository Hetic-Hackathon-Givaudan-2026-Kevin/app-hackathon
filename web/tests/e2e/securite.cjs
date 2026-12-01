const B = process.env.BASE_URL || 'http://127.0.0.1:3300';
const SECRET =
  process.env.GOR_HOST_SECRET || 'secret-de-test-au-moins-32-caracteres';
let f = 0;
const a = (c, m) => {
  if (!c) f++;
  console.log(c ? 'ok  ' : 'FAIL', m);
};
const b64u = (b) =>
  Buffer.from(b)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
async function mint(claims, secret = SECRET) {
  const enc = new TextEncoder();
  const payload = b64u(enc.encode(JSON.stringify(claims)));
  const k = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', k, enc.encode(payload));
  return payload + '.' + b64u(new Uint8Array(mac));
}
(async () => {
  let r = await fetch(B + '/embed', { redirect: 'manual' });
  a(r.status === 401, 'sans jeton : 401 (vu ' + r.status + ')');

  r = await fetch(B + '/embed?t=nimportequoi', { redirect: 'manual' });
  a(r.status === 401, 'jeton bidon : 401 (vu ' + r.status + ')');

  const faux = await mint(
    { user: 'admin', org: 'o', exp: Math.floor(Date.now() / 1000) + 300 },
    'mauvais-secret-mauvais-secret-xx',
  );
  r = await fetch(B + '/embed?t=' + encodeURIComponent(faux), {
    redirect: 'manual',
  });
  a(
    r.status === 401,
    'jeton signe avec un autre secret : 401 (vu ' + r.status + ')',
  );

  const perime = await mint({
    user: 'u',
    org: 'o',
    exp: Math.floor(Date.now() / 1000) - 10,
  });
  r = await fetch(B + '/embed?t=' + encodeURIComponent(perime), {
    redirect: 'manual',
  });
  a(r.status === 401, 'jeton expire : 401 (vu ' + r.status + ')');

  const bon = await mint({
    user: '005xx000001X8ehAAC',
    org: '00Dxx0000001gPLEAY',
    exp: Math.floor(Date.now() / 1000) + 300,
  });
  r = await fetch(B + '/embed?t=' + encodeURIComponent(bon), {
    redirect: 'manual',
  });
  a(
    r.status >= 300 && r.status < 400,
    'jeton valide : redirection (vu ' + r.status + ')',
  );
  const loc = r.headers.get('location') || '';
  a(!loc.includes('t='), 'le jeton est retire de l_URL');
  const sc = r.headers.get('set-cookie') || '';
  a(/gor_sess=/.test(sc), 'session posee');
  a(
    /HttpOnly/i.test(sc) && /Secure/i.test(sc) && /SameSite=none/i.test(sc),
    'cookie HttpOnly + Secure + SameSite=None',
  );

  const cookie = sc.split(';')[0];
  r = await fetch(B + '/embed', {
    headers: { cookie },
    redirect: 'manual',
  });
  a(r.status === 200, 'avec la session : 200 (vu ' + r.status + ')');
  r = await fetch(B + '/embed/preparations', {
    headers: { cookie },
    redirect: 'manual',
  });
  a(
    r.status === 200,
    'la session vaut pour tout le volet, pas que son entrée (vu ' +
      r.status +
      ')',
  );

  r = await fetch(B + '/embed', {
    headers: { cookie: 'gor_sess=bidon.bidon' },
    redirect: 'manual',
  });
  a(r.status === 401, 'session falsifiee : 401 (vu ' + r.status + ')');

  r = await fetch(B + '/', { redirect: 'manual' });
  a(
    r.status === 200,
    'la vitrine publique reste ouverte (vu ' + r.status + ')',
  );
  console.log(
    f ? '\n' + f + ' ECHEC(S)' : '\nTOUS LES TESTS DE SECURITE PASSENT',
  );
})();
