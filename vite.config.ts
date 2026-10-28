import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
import { defineConfig, Plugin } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getLocalIps(): string[] {
  const interfaces = os.networkInterfaces();
  const ips: string[] = [];
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

function downloadApiPlugin(): Plugin {
  return {
    name: 'download-api-middleware',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0];

        if (url === '/api/network-info') {
          res.setHeader('Content-Type', 'application/json');
          const ips = getLocalIps();
          return res.end(JSON.stringify({
            port: 3000,
            localIps: ips,
            primaryLocalIp: ips[0] || '127.0.0.1',
            onlineUrl: process.env.APP_URL || 'https://ais-dev-f3ix4yws4ztwycs5jwapu4-136320041262.us-west2.run.app'
          }));
        }

        if (url === '/gerar_apk_android.sh' || url === '/gerar_apk.sh') {
          const filePath = path.resolve(__dirname, 'scripts/gerar_apk.sh');
          if (fs.existsSync(filePath)) {
            res.setHeader('Content-Type', 'application/x-sh; charset=utf-8');
            res.setHeader('Content-Disposition', 'attachment; filename="gerar_apk.sh"');
            return fs.createReadStream(filePath).pipe(res);
          }
        }
        if (url === '/gerar_apk.py') {
          const filePath = path.resolve(__dirname, 'scripts/gerar_apk.py');
          if (fs.existsSync(filePath)) {
            res.setHeader('Content-Type', 'text/x-python; charset=utf-8');
            res.setHeader('Content-Disposition', 'attachment; filename="gerar_apk.py"');
            return fs.createReadStream(filePath).pipe(res);
          }
        }
        if (url === '/iniciar_servidor_local.sh') {
          const filePath = path.resolve(__dirname, 'iniciar_servidor_local.sh');
          if (fs.existsSync(filePath)) {
            res.setHeader('Content-Type', 'application/x-sh; charset=utf-8');
            res.setHeader('Content-Disposition', 'attachment; filename="iniciar_servidor_local.sh"');
            return fs.createReadStream(filePath).pipe(res);
          }
        }
        if (url === '/iniciar_servidor_local.bat') {
          const filePath = path.resolve(__dirname, 'iniciar_servidor_local.bat');
          if (fs.existsSync(filePath)) {
            res.setHeader('Content-Type', 'application/x-bat; charset=utf-8');
            res.setHeader('Content-Disposition', 'attachment; filename="iniciar_servidor_local.bat"');
            return fs.createReadStream(filePath).pipe(res);
          }
        }
        if (url === '/installer.py' || url === '/instalar_farmacore.py') {
          const filePath = path.resolve(__dirname, 'public/installer.py');
          if (fs.existsSync(filePath)) {
            res.setHeader('Content-Type', 'text/x-python; charset=utf-8');
            res.setHeader('Content-Disposition', 'attachment; filename="installer.py"');
            return fs.createReadStream(filePath).pipe(res);
          }
        }
        if (url === '/farmacore.zip') {
          const filePath = path.resolve(__dirname, 'public/farmacore.zip');
          if (fs.existsSync(filePath)) {
            res.setHeader('Content-Type', 'application/zip');
            res.setHeader('Content-Disposition', 'attachment; filename="farmacore.zip"');
            return fs.createReadStream(filePath).pipe(res);
          }
        }
        if (url === '/executar_farmacore.sh') {
          const filePath = path.resolve(__dirname, 'executar_farmacore.sh');
          if (fs.existsSync(filePath)) {
            res.setHeader('Content-Type', 'application/x-sh; charset=utf-8');
            res.setHeader('Content-Disposition', 'attachment; filename="executar_farmacore.sh"');
            return fs.createReadStream(filePath).pipe(res);
          }
        }
        next();
      });
    }
  };
}

function supabaseApiPlugin(): Plugin {
  return {
    name: 'supabase-api-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/supabase')) {
          return next();
        }

        let body = '';
        req.on('data', chunk => {
          body += chunk;
        });

        req.on('end', async () => {
          let parsedBody: any = {};
          if (body) {
            try {
              parsedBody = JSON.parse(body);
            } catch (e) {
              parsedBody = {};
            }
          }

          res.setHeader('Content-Type', 'application/json');

          try {
            const urlPath = req.url?.split('?')[0];

            if (urlPath === '/api/supabase/test') {
              const { handleTestConnection } = await import('./src/server/supabaseHandler.ts');
              const result = await handleTestConnection(parsedBody);
              res.statusCode = result.success ? 200 : 400;
              res.end(JSON.stringify(result));
            } else if (urlPath === '/api/supabase/init-tables') {
              const { handleInitTables } = await import('./src/server/supabaseHandler.ts');
              const result = await handleInitTables(parsedBody);
              res.statusCode = 200;
              res.end(JSON.stringify(result));
            } else if (urlPath === '/api/supabase/sync-all') {
              const { handleSyncAll } = await import('./src/server/supabaseHandler.ts');
              const result = await handleSyncAll(parsedBody, parsedBody.data || {});
              res.statusCode = 200;
              res.end(JSON.stringify(result));
            } else if (urlPath === '/api/supabase/fetch-all') {
              const { handleFetchAll } = await import('./src/server/supabaseHandler.ts');
              const result = await handleFetchAll(parsedBody);
              res.statusCode = 200;
              res.end(JSON.stringify(result));
            } else {
              res.statusCode = 404;
              res.end(JSON.stringify({ error: 'Endpoint Supabase não encontrado' }));
            }
          } catch (err: any) {
            console.error('Erro na API Supabase:', err);
            res.statusCode = 500;
            res.end(JSON.stringify({
              success: false,
              error: err.message || 'Erro interno no banco PostgreSQL Supabase'
            }));
          }
        });
      });
    }
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), supabaseApiPlugin(), downloadApiPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
      dedupe: ['react', 'react-dom', 'react-is'],
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-is', 'recharts'],
    },
    build: {
      chunkSizeWarningLimit: 3000,
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});


