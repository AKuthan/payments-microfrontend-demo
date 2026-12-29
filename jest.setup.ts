import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'node:util';

// jsdom does not provide TextEncoder/TextDecoder, which React Router needs when it loads.
Object.assign(globalThis, { TextEncoder, TextDecoder });

// jsdom does not implement matchMedia, which Ant Design uses for responsive behaviour.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

// jsdom cannot compute styles of pseudo-elements and logs an error when asked to.
// Ant Design's table asks for one when it measures the scrollbar, so drop that argument.
const originalGetComputedStyle = window.getComputedStyle.bind(window);
window.getComputedStyle = (element: Element) => originalGetComputedStyle(element);

// jsdom has no fetch, and RTK Query warns about that when the API client is created.
// No test should call the network, so this stand-in fails loudly if one tries.
globalThis.fetch = () => Promise.reject(new Error('Network requests are not available in tests'));
