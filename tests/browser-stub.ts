import * as vm from "node:vm";

/** Minimal #app node so CoachApp.boot/render can run under node:test. */
function stubAppRoot(): Record<string, unknown> {
  const root: Record<string, unknown> = {
    innerHTML: "",
    addEventListener: function (): void {},
    contains: function (): boolean { return false; },
    querySelector: function (): null { return null; },
    querySelectorAll: function (): unknown[] { return []; }
  };
  return root;
}

export class BrowserStub {
  static create(opts?: { withAppRoot?: boolean }): vm.Context {
    const appRoot = opts && opts.withAppRoot
      ? stubAppRoot()
      : null;
    const sandbox: Record<string, unknown> = {
      console,
      setTimeout,
      clearTimeout,
      addEventListener: function (): void {},
      removeEventListener: function (): void {},
      document: {
        getElementById: function (id: string): Record<string, unknown> | null {
          return (appRoot && id === "app")
            ? appRoot
            : null;
        },
        addEventListener: function (): void {},
        querySelector: function (): null { return null; },
        querySelectorAll: function (): unknown[] { return []; },
        createElement: function (): Record<string, unknown> {
          return {
            style: {},
            setAttribute: function (): void {},
            appendChild: function (): void {},
            addEventListener: function (): void {}
          };
        },
        activeElement: null
      },
      localStorage: {
        getItem: function (): null { return null; },
        setItem: function (): void {},
        removeItem: function (): void {}
      }
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    return sandbox as vm.Context;
  }
}
