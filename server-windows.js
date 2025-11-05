#!/usr/bin/env node

/**
 * Windows Named Pipe HTTP Server Example
 * 
 * This is a Windows-specific implementation using Named Pipes
 * instead of Unix domain sockets.
 * 
 * Named Pipe Path: \\.\pipe\myserver
 * Postman URL: http://unix:\\\\.\\pipe\\myserver:/hello
 * Or with forward slashes: http://unix://./pipe/myserver:/hello
 */

import http from 'http';
import net from 'net';

// Named pipe path for Windows
const PIPE_PATH = '\\\\.\\pipe\\myserver';

// Create HTTP server
const server = http.createServer((req, res) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('X-Powered-By', 'Windows Named Pipe Server');

  // Route handling
  if (req.url === '/hello' && req.method === 'GET') {
    res.statusCode = 200;
    res.end(JSON.stringify({
      message: 'Hello from Windows Named Pipe!',
      path: req.url,
      method: req.method,
      timestamp: new Date().toISOString()
    }));
  } else if (req.url === '/' && req.method === 'GET') {
    res.statusCode = 200;
    res.end(JSON.stringify({
      message: 'Windows Named Pipe HTTP Server',
      pipePath: PIPE_PATH,
      availableEndpoints: [
        'GET /',
        'GET /hello'
      ],
      postmanURL: `http://unix:${PIPE_PATH.replace(/\\/g, '\\\\')}:/hello`,
      postmanURLForwardSlash: 'http://unix://./pipe/myserver:/hello',
      timestamp: new Date().toISOString()
    }));
  } else {
    res.statusCode = 404;
    res.end(JSON.stringify({
      error: 'Not Found',
      path: req.url
    }));
  }
});

// Listen on named pipe (Windows only)
server.listen(PIPE_PATH, () => {
  console.log('=====================================');
  console.log('Windows Named Pipe HTTP Server started');
  console.log('=====================================');
  console.log(`Pipe path: ${PIPE_PATH}`);
  console.log(`\nPostman URLs:`);
  console.log(`  Backward slash: http://unix:${PIPE_PATH.replace(/\\/g, '\\\\')}:/hello`);
  console.log(`  Forward slash:  http://unix://./pipe/myserver:/hello`);
  console.log('\nPress Ctrl+C to stop the server');
  console.log('=====================================\n');
});

// Graceful shutdown
const cleanup = () => {
  console.log('\nShutting down server...');
  server.close(() => {
    console.log('Server stopped');
    process.exit(0);
  });
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

server.on('error', (err) => {
  console.error('Server error:', err);
  if (err.code === 'EADDRINUSE') {
    console.error('\nThe named pipe is already in use. Make sure no other instance is running.');
  }
  process.exit(1);
});

