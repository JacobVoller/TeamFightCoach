import * as vm from "node:vm";
import type { CoachVm } from "./coach-vm";
import { BrowserStub } from "./browser-stub";
import { CompiledScript } from "./compiled-script";

export class CoachPage {
  outDir: string;
  rels: string[];

  constructor(outDir: string) {
    this.outDir = outDir;
    this.rels = [
      "data/comps.js",
      "data/items.js",
      "logic/constants.js",
      "data.js",
      "logic/state.js",
      "logic/board.js",
      "logic/gear.js",
      "logic/craft.js",
      "logic/action-capacity.js",
      "logic/craft-removal.js",
      "logic/guidance.js",
      "logic/sets.js",
      "logic/strategy-base.js",
      "logic/coach.js",
      "sets/18/set.js",
      "sets/18/strats/eclipse.js",
      "sets/18/strats/teemo.js",
      "sets/19/augments.js",
      "sets/19/set.js",
      "sets/19/auto-combine.js",
      "sets/19/strats/hyperpop-reroll/constants.js",
      "sets/19/strats/hyperpop-reroll/game-file-legacy.js",
      "sets/19/strats/hyperpop-reroll/policies/constants.js",
      "sets/19/strats/hyperpop-reroll/policies/leveling.js",
      "sets/19/strats/hyperpop-reroll/policies/items.js",
      "sets/19/strats/hyperpop-reroll/policies/components.js",
      "sets/19/strats/hyperpop-reroll/policies/component-picks.js",
      "sets/19/strats/hyperpop-reroll/policies/pivot.js",
      "sets/19/strats/hyperpop-reroll/hyperpop-reroll.js",
      "sets/19/strats/ionic.js",
      "sets/19/strats/jhin.js",
      "sets/19/strats/kda.js",
      "sets/19/strats/jaxdd.js",
      "sets/19/strats/renegade-reroll.js",
      "domain/game-state-factory.js",
      "domain/game-engine.js",
      "domain/set-adapter.js",
      "domain/policies/economy.js",
      "ui/action-copy.js",
      "ui/action-reason.js",
      "domain/strategy-facade.js",
      "sets/19/strats/hyperpop-reroll/hyperpop-reroll-strategy.js",
      "sets/19/strats/jhin-strategy.js",
      "sets/19/strats/kda-strategy.js",
      "sets/19/strats/jaxdd-strategy.js",
      "sets/19/strats/renegade-reroll-strategy.js",
      // UI scripts (formatter before view) match index.html.
      "ui/formatter.js",
      "ui/view.js"
    ];
  }

  load(opts?: { withApp?: boolean }): CoachVm {
    const withApp = !!(opts && opts.withApp);
    const ctx = vm.createContext(BrowserStub.create({ withAppRoot: withApp }));
    const rels = withApp
      ? this
        .rels
        .concat(["app.js"])
      : this.rels;
    rels.forEach((rel) => {
      const script = new CompiledScript(this.outDir, rel);
      vm.runInContext(script.code, ctx, { filename: script.filename });
    });
    const vmCtx = ctx as unknown as CoachVm;

    if (withApp && vmCtx.coachApp) {
      // Avoid full page HTML/DOM binding after state mutations in unit tests.
      vmCtx
        .coachApp
        .render = function (): void {};
      vmCtx
        .coachApp
        .persist = function (): void {};
    }

    return vmCtx;
  }
}
