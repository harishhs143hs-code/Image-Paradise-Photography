const express = require('express');
const fs = require('fs');
const path = require('path');

const leadsHandler = require('./api/leads');
const adminLeadsHandler = require('./api/admin/leads');
const dashboardConfigHandler = require('./api/dashboard-config');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

const REDIRECTS = {
  '/index.html': '/',
  '/index.php': '/',
  '/wedding-photography-under-40000-chennai.html': '/packages.html',
  '/wedding-photography-under-50000-chennai.html': '/packages.html',
  '/wedding-photographer-chennai.html': '/wedding-photographer-chennai',
  '/wedding-photographer-avadi.html': '/wedding-photographer-avadi',
  '/wedding-photographer-tiruvallur.html': '/wedding-photographer-tiruvallur',
  '/wedding-photographer-ambattur.html': '/wedding-photographer-ambattur',
  '/wedding-videography-chennai.html': '/wedding-videography-chennai',
  '/blog.html': '/blog',
  '/pre-wedding-shoot-chennai': '/pre-wedding-shoot-chennai.html',
};

const REWRITES = {
  '/wedding-photographer-chennai': '/wedding-photographer-chennai.html',
  '/wedding-photographer-avadi': '/wedding-photographer-avadi.html',
  '/wedding-photographer-tiruvallur': '/wedding-photographer-tiruvallur.html',
  '/wedding-photographer-ambattur': '/wedding-photographer-ambattur.html',
  '/wedding-videography-chennai': '/wedding-videography-chennai.html',
  '/blog': '/blog.html',
};

function wrapHandler(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res);
    } catch (err) {
      next(err);
    }
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Safe baseline HTTP security headers (iframe-compatible)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Explicit plain-text Markdown serving for /llms.txt (Lighthouse & AI crawler compliance)
  app.get('/llms.txt', (_req, res) => {
    const candidates = [
      path.join(__dirname, 'public', 'llms.txt'),
      path.join(__dirname, 'dist', 'llms.txt'),
      path.join(__dirname, 'llms.txt'),
    ];
    const target = candidates.find((p) => fs.existsSync(p));
    if (!target) return res.status(404).type('text/plain; charset=utf-8').send('Not Found');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(target);
  });

  // API endpoints (formerly Vercel serverless functions)
  app.all('/api/leads', wrapHandler(leadsHandler));
  app.all('/api/admin/leads', wrapHandler(adminLeadsHandler));
  app.all('/api/dashboard-config', wrapHandler(dashboardConfigHandler));

  // Redirects matching vercel.json
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const target = REDIRECTS[req.path];
    if (target) {
      const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      return res.redirect(301, target + qs);
    }
    return next();
  });

  if (!isProd) {
    // Rewrite extensionless routes before Vite middleware handles them
    app.use((req, _res, next) => {
      const target = REWRITES[req.path];
      if (target) {
        const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
        req.url = target + qs;
      }
      next();
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: HOST,
        port: PORT,
        strictPort: false,
      },
      appType: 'mpa',
    });
    app.use(vite.middlewares);

    app.use((_req, res) => {
      const notFoundPath = path.join(__dirname, '404.html');
      if (fs.existsSync(notFoundPath)) {
        res.status(404).sendFile(notFoundPath);
      } else {
        res.status(404).send('Not Found');
      }
    });
  } else {
    const distDir = path.join(__dirname, 'dist');

    // Handle clean-URL rewrites against built static HTML files
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      const target = REWRITES[req.path];
      if (target) {
        const filePath = path.join(distDir, target.replace(/^\//, ''));
        if (fs.existsSync(filePath)) return res.sendFile(filePath);
      }
      return next();
    });

    app.use('/share', express.static(path.join(__dirname, 'share')));
    app.use(express.static(distDir));

    app.use((_req, res) => {
      const notFoundPath = path.join(distDir, '404.html');
      if (fs.existsSync(notFoundPath)) {
        res.status(404).sendFile(notFoundPath);
      } else {
        res.status(404).send('Not Found');
      }
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('[server error]', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.listen(PORT, HOST, () => {
    console.log(`Server running at http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
