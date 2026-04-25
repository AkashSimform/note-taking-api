/**
 * Development Server
 * Serves UI and handles API requests
 */

import { createServer as createViteServer } from 'vite';
import { createServer as createHttpServer } from 'http';
import { createConnection } from './db/connection.js';
import { handleRequest } from './api/routes.js';

const PORT = 5173;

async function startServer() {
  try {
    // Initialize database connection
    const db = createConnection();
    console.log('✓ Database connected');

    // Create Vite dev server in middleware mode
    const vite = await createViteServer({
      root: './src/ui',
      server: {
        middlewareMode: true,
      },
      configFile: false,
      appType: 'spa',
    });

    // Create HTTP server
    const server = createHttpServer(async (req, res) => {
      // Handle API routes FIRST before Vite
      if (req.url?.startsWith('/api')) {
        try {
          console.log(`API Request: ${req.method} ${req.url}`);
          
          // Parse request body for POST/PATCH
          let body: unknown = undefined;
          if (req.method === 'POST' || req.method === 'PATCH') {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(chunk as Buffer);
            }
            const bodyStr = Buffer.concat(chunks).toString();
            body = bodyStr ? JSON.parse(bodyStr) : undefined;
          }

          // Parse query string
          const url = new URL(req.url || '', `http://localhost:${PORT}`);
          const query: Record<string, string> = {};
          url.searchParams.forEach((value, key) => {
            query[key] = value;
          });

          // Handle API request
          const apiRequest = {
            method: req.method || 'GET',
            path: url.pathname.replace('/api', ''),
            body,
            query,
          };

          const response = await handleRequest(db, apiRequest);

          // Send response
          res.statusCode = response.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(response.body));
          return;
        } catch (error) {
          console.error('API Error:', error);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            error: 'Internal Server Error',
            message: error instanceof Error ? error.message : 'Unknown error',
          }));
          return;
        }
      }

      // Let Vite handle UI requests
      vite.middlewares(req, res);
    });

    server.listen(PORT, () => {
      console.log(`\n✨ Notes API server running on http://localhost:${PORT}`);
      console.log(`   UI: http://localhost:${PORT}`);
      console.log(`   API: http://localhost:${PORT}/api/notes\n`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
