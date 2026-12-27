/**
 * Visits are counted by Vercel Web Analytics: its script, loaded in app/layout.tsx and in
 * public/walled-garden/index.html, comes from this site's own address and sets no cookies.
 * It sees page loads and followed links by itself, but not a story opened in the grid,
 * where only the address changes.
 */
declare global {
  interface Window {
    /** There once the script has loaded; missing in development and behind some ad blockers. */
    va?: (event: "pageview", data: object) => void;
  }
}

/** Counts the address now in the address bar as a viewed page. */
export function countView() {
  window.va?.("pageview", {});
}
