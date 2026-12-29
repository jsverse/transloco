#!/usr/bin/env node
import { assertSupportedNode } from './node-version';

// Before the program, and everything it loads, is so much as parsed: an old
// Node.js can't run it and may not even be able to read it. What is imported
// above has to stay plain enough for any Node.js there is.
assertSupportedNode();

const { main } = await import('./main');

await main();
