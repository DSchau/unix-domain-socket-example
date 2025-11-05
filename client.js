#!/usr/bin/env node

import http from 'http';
import crypto from 'crypto';

// Get machine ID from environment or generate a random one
const MACHINE_ID = process.env.MACHINE_ID || crypto.randomBytes(8).toString('hex');
const SOCKET_PATH = `/tmp/http-socket-${MACHINE_ID}.sock`;

/**
 * Make an HTTP request over Unix domain socket
 * @param {string} path - The resource path (e.g., '/hello')
 * @param {string} method - HTTP method (default: 'GET')
 * @param {object} data - Optional data for POST requests
 */
function makeRequest(path = '/', method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      socketPath: SOCKET_PATH,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Unix-Domain-Socket-Client/1.0'
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        console.log(`\n${'='.repeat(50)}`);
        console.log(`Request: ${method} ${path}`);
        console.log(`Status: ${res.statusCode} ${res.statusMessage}`);
        console.log(`Headers:`, res.headers);
        console.log(`Response Body:`);
        try {
          const parsed = JSON.parse(responseData);
          console.log(JSON.stringify(parsed, null, 2));
        } catch (e) {
          console.log(responseData);
        }
        console.log(`${'='.repeat(50)}\n`);
        resolve({ statusCode: res.statusCode, body: responseData, headers: res.headers });
      });
    });

    req.on('error', (err) => {
      console.error(`Error making request to ${path}:`, err.message);
      reject(err);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

// Main execution
async function main() {
  console.log('Unix Domain Socket Client');
  console.log(`Machine ID: ${MACHINE_ID}`);
  console.log(`Connecting to: ${SOCKET_PATH}\n`);

  try {
    // Test various endpoints
    await makeRequest('/');
    await new Promise(resolve => setTimeout(resolve, 100)); // Small delay for readability

    await makeRequest('/hello');
    await new Promise(resolve => setTimeout(resolve, 100));

    await makeRequest('/headers');
    await new Promise(resolve => setTimeout(resolve, 100));

    await makeRequest('/echo', 'POST', { 
      test: 'data',
      message: 'Hello from client!'
    });
    await new Promise(resolve => setTimeout(resolve, 100));

    await makeRequest('/status/201');
    await new Promise(resolve => setTimeout(resolve, 100));

    await makeRequest('/nonexistent');

    console.log('✅ All requests completed successfully!');
  } catch (err) {
    console.error('❌ Error:', err.message);
    console.error('\nMake sure the server is running with the same MACHINE_ID:');
    console.error(`  MACHINE_ID=${MACHINE_ID} npm run server`);
    console.error('\nOr run the client with the server\'s MACHINE_ID:');
    console.error(`  MACHINE_ID=<server-machine-id> npm run client`);
    process.exit(1);
  }
}

main();

