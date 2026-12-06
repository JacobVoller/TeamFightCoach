/** Load compiled classic scripts from out/ into a shared vm context (same globals as index.html). */
import type { CoachVm } from "./coach-vm";
import { CoachPage } from "./coach-page";
import { OUT } from "./paths";

export type { CoachVm } from "./coach-vm";
export { ROOT, OUT } from "./paths";
export { CompiledScript } from "./compiled-script";
export { BrowserStub } from "./browser-stub";
export { CoachPage } from "./coach-page";

function loadCoach(): CoachVm {
  return new CoachPage(OUT).load();
}

/** Same globals as the browser page, including CoachApp (`app.js`). */
function loadCoachApp(): CoachVm {
  return new CoachPage(OUT).load({ withApp: true });
}

export { loadCoach, loadCoachApp };
