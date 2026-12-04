/* Service worker do Sítio Vovó Esperança
   - Página: busca sempre a versão nova na rede; sem internet, usa a última salva.
   - Fotos, ícones e fontes: usa o que já está salvo e atualiza em segundo plano.
   Ao mudar arquivos importantes, aumente o número da VERSAO. */
const VERSAO = 'vovo-v1';
const ESSENCIAIS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './img/foto-27.webp',
  './img/icon-192.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ESSENCIAIS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mesmoSite = url.origin === self.location.origin;
  const fonte = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!mesmoSite && !fonte) return;

  // Página: rede primeiro
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put('./index.html', copia)); return r; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Demais arquivos: cache primeiro, atualiza em segundo plano
  e.respondWith(
    caches.match(req).then((salvo) => {
      const daRede = fetch(req).then((r) => {
        if (r && (r.ok || r.type === 'opaque')) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); }
        return r;
      }).catch(() => salvo);
      return salvo || daRede;
    })
  );
});
