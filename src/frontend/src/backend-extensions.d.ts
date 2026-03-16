export {};

// Augment backendInterface to allow dynamic method calls
// This is needed because the Backend class uses a Proxy to forward method calls
// to the underlying actor, which TypeScript cannot statically type.
declare module "./backend" {
  interface backendInterface {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any;
  }
}
