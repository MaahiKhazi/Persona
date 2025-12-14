/**
 * Test setup file
 */
const { expect } = require('chai');
const sinon = require('sinon');

// Global test utilities
global.expect = expect;
global.sinon = sinon;

// Reset sinon sandbox before each test
beforeEach(() => {
  if (global.sandbox) {
    global.sandbox.restore();
  }
  global.sandbox = sinon.createSandbox();
});

afterEach(() => {
  if (global.sandbox) {
    global.sandbox.restore();
  }
});

