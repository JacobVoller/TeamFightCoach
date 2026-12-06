"use strict";

module.exports = {
  rules: {
    "if-continue-own-line": require("./if-continue-own-line.cjs"),
    "ternary-question-colon-own-line": require("./ternary-question-colon-own-line.cjs"),
    "if-block-blank-lines": require("./if-block-blank-lines.cjs"),
    "simple-control-flow": require("./simple-control-flow.cjs"),
    "one-declaration-per-file": require("./one-declaration-per-file.cjs"),
    "chained-member-own-line": require("./chained-member-own-line.cjs"),
    "if-return-ternary": require("./if-return-ternary.cjs")
  }
};
