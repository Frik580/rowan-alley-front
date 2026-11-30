// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'node:util';

// React Router uses the Encoding API, which Jest 27's jsdom does not expose.
global.TextDecoder ??= TextDecoder;
global.TextEncoder ??= TextEncoder;
