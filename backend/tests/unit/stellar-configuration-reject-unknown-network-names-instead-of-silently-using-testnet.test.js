'use strict';
/**
 * Regression: resolvePassphrase must reject unknown STELLAR_NETWORK names
 * instead of silently falling back to TESTNET. Known aliases resolve
 * consistently; explicit NETWORK_PASSPHRASE takes precedence.
 */
const { expect } = require('chai');

describe('Stellar configuration rejects unknown network names', () => {
  const ORIGINAL_ENV = { ...process.env };

  function resetEnv() {
    delete process.env.NETWORK_PASSPHRASE;
    delete process.env.STELLAR_NETWORK;
    delete process.env.HORIZON_URL;
    delete process.env.SOROBAN_RPC_URL;
    // Clear require cache so module re-evaluates with fresh env
    Object.keys(require.cache).forEach((k) => {
      if (k.includes('config/stellar') || k.includes('@stellar/stellar-sdk')) {
        delete require.cache[k];
      }
    });
  }

  afterEach(() => {
    resetEnv();
    Object.assign(process.env, ORIGINAL_ENV);
  });

  it('throws on unknown STELLAR_NETWORK instead of silently using testnet', () => {
    resetEnv();
    process.env.STELLAR_NETWORK = 'not-a-real-network';
    process.env.HORIZON_URL = 'https://horizon-testnet.stellar.org';
    expect(() => require('../../../src/config/stellar')).to.throw(
      /STELLAR_NETWORK.*not a supported network/i
    );
  });

  it('known alias "mainnet" resolves to PUBLIC passphrase', () => {
    resetEnv();
    process.env.STELLAR_NETWORK = 'mainnet';
    process.env.HORIZON_URL = 'https://horizon.stellar.org';
    const stellar = require('../../../src/config/stellar');
    const StellarSdk = require('@stellar/stellar-sdk');
    expect(stellar.passphrase).to.equal(StellarSdk.Networks.PUBLIC);
  });

  it('known alias "testnet" resolves to TESTNET passphrase', () => {
    resetEnv();
    process.env.STELLAR_NETWORK = 'testnet';
    process.env.HORIZON_URL = 'https://horizon-testnet.stellar.org';
    const stellar = require('../../../src/config/stellar');
    const StellarSdk = require('@stellar/stellar-sdk');
    expect(stellar.passphrase).to.equal(StellarSdk.Networks.TESTNET);
  });

  it('explicit NETWORK_PASSPHRASE takes precedence over named network', () => {
    resetEnv();
    process.env.STELLAR_NETWORK = 'testnet';
    process.env.NETWORK_PASSPHRASE = 'My Custom Passphrase';
    process.env.HORIZON_URL = 'https://horizon-testnet.stellar.org';
    const stellar = require('../../../src/config/stellar');
    expect(stellar.passphrase).to.equal('My Custom Passphrase');
  });

  it('rejects invalid HORIZON_URL with setting name in error', () => {
    resetEnv();
    process.env.STELLAR_NETWORK = 'testnet';
    process.env.HORIZON_URL = 'not-a-url';
    expect(() => require('../../../src/config/stellar')).to.throw(/HORIZON_URL/);
  });
});
