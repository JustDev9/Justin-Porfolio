import '@testing-library/jest-dom';
import { format } from 'node:util';

console.error = (...args: unknown[]) => {
  throw new Error(`Unexpected console.error: ${format(...args)}`);
};
