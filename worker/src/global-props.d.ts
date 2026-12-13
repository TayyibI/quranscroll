// Tells `cloudflare:workers` `exports` the shape of this Worker's main module (used by tests).
declare namespace Cloudflare {
  interface GlobalProps {
    mainModule: typeof import('./index');
  }
}
