#!/usr/bin/env node
import { build } from 'vite';
import config from './vite.config.js';

try {
  await build(config);
  process.exit(0);
} catch (error) {
  console.error('Build failed:', error);
  process.exit(1);
}

