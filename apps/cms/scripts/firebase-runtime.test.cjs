const assert = require('node:assert/strict');
const { generateKeyPairSync, sign, verify } = require('node:crypto');
const { createRequire } = require('node:module');
const path = require('node:path');
const test = require('node:test');

// Reproduce the serverless loader constraint even on newer local Node versions.
test('Firebase Auth loads without synchronous ESM require support', () => {
  assert.equal(process.features.require_module, false);
  assert.equal(typeof require('firebase-admin/auth').getAuth, 'function');
});

test('Firebase JWKS dependency converts signing keys and rejects invalid keys', async () => {
  const adminRequire = createRequire(require.resolve('firebase-admin/auth'));
  const utilsPath = path.join(path.dirname(adminRequire.resolve('jwks-rsa')), 'utils.js');
  const { retrieveSigningKeys } = require(utilsPath);
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'runtime-check', alg: 'RS256', use: 'sig' };
  const keys = await retrieveSigningKeys([jwk]);
  assert.equal(keys.length, 1);
  assert.equal(keys[0].kid, jwk.kid);
  const message = Buffer.from('Firebase JWKS runtime regression check');
  const signature = sign('sha256', message, privateKey);
  assert.equal(verify('sha256', message, keys[0].getPublicKey(), signature), true);
  assert.equal(verify('sha256', Buffer.from('tampered'), keys[0].getPublicKey(), signature), false);
  assert.deepEqual(await retrieveSigningKeys([{ kty: 'RSA', kid: 'invalid' }]), []);

  // The package eagerly exports Passport too; it has a separate jose import.
  const { passportJwtSecret } = adminRequire('jwks-rsa');
  const provider = passportJwtSecret({
    jwksUri: 'https://example.invalid/jwks',
    getKeysInterceptor: async () => [jwk],
  });
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', kid: jwk.kid })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub: 'runtime-check' })).toString('base64url');
  const input = `${header}.${payload}`;
  const token = `${input}.${sign('sha256', Buffer.from(input), privateKey).toString('base64url')}`;
  const getKey = (rawToken) => new Promise((resolve, reject) => {
    provider({}, rawToken, (error, key) => error ? reject(error) : resolve(key));
  });
  assert.equal(await getKey(token), keys[0].getPublicKey());
  assert.equal(await getKey('invalid-token'), null);
});
