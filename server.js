#!/usr/bin/env node

import http from 'http';
import fs from 'fs';
import crypto from 'crypto';

// Generate a random machine ID (or use environment variable if provided)
const MACHINE_ID = process.env.MACHINE_ID || crypto.randomBytes(8).toString('hex');

// Socket file path with machine ID
const SOCKET_PATH = `/tmp/http-socket-${MACHINE_ID}.sock`;

// Clean up existing socket file if it exists
if (fs.existsSync(SOCKET_PATH)) {
  console.log(`Removing existing socket file: ${SOCKET_PATH}`);
  fs.unlinkSync(SOCKET_PATH);
}

// Create HTTP server
const server = http.createServer((req, res) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);

  // Set common headers
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('X-Powered-By', 'Unix Domain Socket Server');

  // Route handling
  if (req.url === '/hello' && req.method === 'GET') {
    res.statusCode = 200;
    res.end(JSON.stringify({
      message: 'Hello from Unix Domain Socket!',
      path: req.url,
      method: req.method,
      timestamp: new Date().toISOString()
    }));
  } else if (req.url === '/echo' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      res.statusCode = 200;
      res.end(JSON.stringify({
        message: 'Echo response',
        receivedBody: body,
        contentType: req.headers['content-type'],
        timestamp: new Date().toISOString()
      }));
    });
  } else if (req.url === '/headers' && req.method === 'GET') {
    res.statusCode = 200;
    res.end(JSON.stringify({
      message: 'Request headers',
      headers: req.headers,
      timestamp: new Date().toISOString()
    }));
  } else if (req.url === '/status/201' && req.method === 'GET') {
    res.statusCode = 201;
    res.end(JSON.stringify({
      message: 'Created',
      statusCode: 201
    }));
  } else if (req.url === '/status/404' && req.method === 'GET') {
    res.statusCode = 404;
    res.end(JSON.stringify({
      error: 'Not Found',
      statusCode: 404
    }));
  } else if (req.url === '/' && req.method === 'GET') {
    res.statusCode = 200;
    res.end(JSON.stringify({
      message: 'Unix Domain Socket HTTP Server',
      machineId: MACHINE_ID,
      socketPath: SOCKET_PATH,
      availableEndpoints: [
        'GET /',
        'GET /hello',
        'POST /echo',
        'GET /headers',
        'GET /status/201',
        'GET /status/404'
      ],
      postmanURL: `http://unix:${SOCKET_PATH}:/hello`,
      timestamp: new Date().toISOString()
    }));
  } else {
    res.statusCode = 404;
    res.end(JSON.stringify({
      error: 'Not Found',
      path: req.url,
      message: `The endpoint ${req.url} does not exist`
    }));
  }
});

// Listen on Unix domain socket
server.listen(SOCKET_PATH, () => {
  console.log('=====================================');
  console.log('Unix Domain Socket HTTP Server started');
  console.log('=====================================');
  console.log(`Machine ID: ${MACHINE_ID}`);
  console.log(`Socket path: ${SOCKET_PATH}`);
  console.log(`\nPostman URLs:`);
  console.log(`  - http://unix:${SOCKET_PATH}:/`);
  console.log(`  - http://unix:${SOCKET_PATH}:/hello`);
  console.log(`  - http://unix:${SOCKET_PATH}:/echo (POST)`);
  console.log(`  - http://unix:${SOCKET_PATH}:/headers`);
  console.log(`\nOr shorthand (defaults to http):`);
  console.log(`  - unix:${SOCKET_PATH}:/hello`);
  console.log(`\nTo connect client to this server, run:`);
  console.log(`  MACHINE_ID=${MACHINE_ID} npm run client`);
  console.log('\nPress Ctrl+C to stop the server');
  console.log('=====================================\n');
});

// Graceful shutdown
const cleanup = () => {
  console.log('\nShutting down server...');
  server.close(() => {
    if (fs.existsSync(SOCKET_PATH)) {
      fs.unlinkSync(SOCKET_PATH);
      console.log(`Removed socket file: ${SOCKET_PATH}`);
    }
    console.log('Server stopped');
    process.exit(0);
  });
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

// Handle errors
server.on('error', (err) => {
  console.error('Server error:', err);
  cleanup();
});

