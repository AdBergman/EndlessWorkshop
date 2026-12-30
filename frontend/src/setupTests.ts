import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

// A page loaded on demand can take longer than the usual second on a busy machine. A test that passes waits no longer than before.
configure({ asyncUtilTimeout: 4000 });

function createTestStorage(): Storage {
    const values = new Map<string, string>();

    return {
        get length() {
            return values.size;
        },
        clear() {
            values.clear();
        },
        getItem(key: string) {
            return values.get(key) ?? null;
        },
        key(index: number) {
            return Array.from(values.keys())[index] ?? null;
        },
        removeItem(key: string) {
            values.delete(key);
        },
        setItem(key: string, value: string) {
            values.set(key, value);
        },
    };
}

Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: createTestStorage(),
});

// A test has a wide window until it says otherwise. The window of jsdom is 1024 pixels, too small for what stands beside a page, and cannot be changed.
Object.defineProperty(globalThis, "matchMedia", {
    configurable: true,
    writable: true,
    value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
});
