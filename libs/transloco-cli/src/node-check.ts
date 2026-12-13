// Internal entry point for the legacy tool bins: importing it first thing
// ends the process on a Node.js version the CLI doesn't support. Not a public API.
import { assertSupportedNode } from './node-version';

assertSupportedNode();
