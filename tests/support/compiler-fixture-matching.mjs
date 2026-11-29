/**
@file Compiler-fixture matching and escape scanning for the fx-surface suite.

Owns the translation of ReScript 12.3.1 build output into diagnostics, the
exact match a negative fixture must satisfy, the syntactic cast scan for
accepted sources, the one-line-control comparison, the inventory validation
that must pass before any case is compiled, and the classification of a build
result before its diagnostics are read. Permitted callers are exactly
`tests/compiler-fixtures.test.mjs` and
`tests/compiler-fixture-matching.test.mjs`. This is not a generic test
framework: it registers no plugin, discovers no files, and runs no build. See
`docs/developers-guide.md`, "Compiler fixtures", before extracting anything
here.
*/

import { basename } from "node:path";

// ANSI SGR and erase sequences emitted by the compiler's coloured output.
// The escape is built at runtime so the linter's control-character rule sees
// no literal control character in a regular expression.
const ESCAPE = String.fromCharCode(27);
const ANSI = new RegExp(`${ESCAPE}\\[[0-9;]*[A-Za-z]`, "g");

// The three diagnostic headers a build can print. ReScript 12.3.1 promotes a
// warning to an error with the `(configured as error)` suffix, but an
// unpromoted warning header counts too: the fixture configuration promotes
// every warning, so an unpromoted one is a wrong diagnostic that must not be
// absorbed into the expected error block.
const HEADER =
  /(We've found a bug for you!|Warning number \d+(?: \(configured as error\))?|Syntax error!)/g;

// The `path:line:column` line that follows every header.
const LOCATION = /([^\s:]+):(\d+):\d+/;

/** Collapses runs of whitespace so diagnostic text compares stably. */
const collapse = (text) => text.replace(/\s+/g, " ").trim();

/** Classifies one matched header as `syntax`, `warning`, or `error`. */
function kindOf(header) {
  if (header === "Syntax error!") return "syntax";
  if (header.startsWith("Warning number")) return "warning";
  return "error";
}

/**
 * Splits compiler output into diagnostics.
 *
 * ANSI escapes are removed, whitespace is collapsed, and every diagnostic
 * header starts a new entry. Each entry carries its `kind` (`error`,
 * `warning`, or `syntax`), the location's file basename and first line, and
 * the normalized diagnostic text. Text before the first header is discarded;
 * trailing build-summary text belongs to the last diagnostic.
 */
export function parseDiagnostics(output) {
  const text = output.replace(ANSI, "").replace(/\r/g, "");
  const headers = [...text.matchAll(HEADER)];
  return headers.map((match, index) => {
    const start = match.index;
    const end =
      index + 1 < headers.length ? headers[index + 1].index : text.length;
    const block = collapse(text.slice(start, end));
    const location = LOCATION.exec(block);
    return {
      kind: kindOf(match[1]),
      file: location ? basename(location[1]) : null,
      line: location ? Number(location[2]) : null,
      text: block,
    };
  });
}

/**
 * Accepts exactly one diagnostic matching the expectation.
 *
 * The single diagnostic must name the expected file and first line, and its
 * normalized text must contain every fragment. A warning (promoted or not), a
 * second error, a syntax error, a wrong file or line, or a missing fragment
 * all reject.
 */
export function matchesExpectation(diagnostics, expect) {
  if (diagnostics.length !== 1) return false;
  const [diagnostic] = diagnostics;
  if (diagnostic.kind !== "error") return false;
  if (diagnostic.file !== expect.file) return false;
  if (diagnostic.line !== expect.line) return false;
  return expect.fragments.every((fragment) =>
    diagnostic.text.includes(collapse(fragment)),
  );
}

// Every syntactic unchecked conversion escape the repository forbids in an
// accepted source. `:>` is deliberately detected syntactically; an accepted
// case carries a declared `castScanExemption` only when the coercion is a
// declared variance witness (ADR 005 scopes `:>` to requirement rows).
const ESCAPES = [
  { kind: "Obj.magic", pattern: /Obj\.magic/g },
  { kind: ":>", pattern: /:>/g },
  { kind: "%identity", pattern: /%identity/g },
  { kind: "%raw", pattern: /%raw/g },
  { kind: "external", pattern: /\bexternal\b/g },
];

/**
 * Reports unchecked conversion escapes in a source.
 *
 * Returns one finding per escape, sorted by source index, each with its kind,
 * one-based line, zero-based index, and the trimmed source line. The result
 * is deterministic so a unit suite can assert on it.
 */
export function scanForCasts(source) {
  const lines = source.split("\n");
  const findings = [];
  for (const { kind, pattern } of ESCAPES) {
    for (const match of source.matchAll(pattern)) {
      const index = match.index;
      const line = source.slice(0, index).split("\n").length;
      findings.push({ kind, line, index, text: lines[line - 1].trim() });
    }
  }
  return findings.sort(
    (left, right) =>
      left.index - right.index || left.kind.localeCompare(right.kind),
  );
}

/**
 * True only when two sources have the same line count and exactly one
 * differing line.
 */
export function differsByOneLine(a, b) {
  const left = a.split("\n");
  const right = b.split("\n");
  if (left.length !== right.length) return false;
  let differing = 0;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) differing += 1;
  }
  return differing === 1;
}

const CASE_KINDS = new Set(["accept", "reject"]);

// The one committed negative that exists to show a syntax fault cannot satisfy
// a type expectation, so it deliberately has no accept-kind control.
const UNCONTROLLED_REJECTS = new Set(["wrong-reason-control"]);

const isNonemptyString = (value) =>
  typeof value === "string" && value.trim() !== "";

const isPositiveInteger = (value) => Number.isInteger(value) && value > 0;

/** The fixture-relative path an entry's source occupies. */
const fileOf = (entry) =>
  isNonemptyString(entry.file) ? entry.file : `cases/${entry.id}.res`;

/**
 * Reports every structural problem in the committed fixture metadata.
 *
 * Returns one human-readable problem per defect and an empty array for a
 * well-formed inventory. The runner throws on a nonempty result before any
 * case is compiled, so a malformed inventory can never report a passing case;
 * a unit suite exercises each rule with a mutated copy. The rules are this
 * suite's contract, not a general schema: a nonempty case list, unique
 * identifiers and files, a Given/When/Then title, supported kinds,
 * well-formed expectations and exemptions, and one accept-kind control for
 * every ordinary rejection.
 */
export function validateCases(metadata) {
  if (
    metadata === null ||
    typeof metadata !== "object" ||
    Array.isArray(metadata)
  ) {
    return ["metadata must be an object"];
  }
  const { cases } = metadata;
  if (!Array.isArray(cases) || cases.length === 0) {
    return ["cases must be a nonempty array"];
  }
  const problems = [];
  const ids = new Set();
  const files = new Set();
  for (const [index, entry] of cases.entries()) {
    const where = `cases[${index}]`;
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
      problems.push(`${where} must be an object`);
      continue;
    }
    if (!isNonemptyString(entry.id)) {
      problems.push(`${where}.id must be a nonempty string`);
    } else if (ids.has(entry.id)) {
      problems.push(`${where}.id duplicates ${entry.id}`);
    } else {
      ids.add(entry.id);
    }
    if (!isNonemptyString(entry.title)) {
      problems.push(`${where}.title must be a nonempty string`);
    }
    if (entry.file !== undefined && !isNonemptyString(entry.file)) {
      problems.push(`${where}.file must be a nonempty string`);
    } else {
      const file = fileOf(entry);
      if (files.has(file)) {
        problems.push(`${where}.file duplicates ${file}`);
      } else {
        files.add(file);
      }
    }
    if (!CASE_KINDS.has(entry.kind)) {
      problems.push(`${where}.kind must be accept or reject`);
      continue;
    }
    if (entry.kind === "reject") {
      const expect = entry.expect;
      if (expect === null || typeof expect !== "object") {
        problems.push(`${where}.expect must be an object`);
      } else {
        if (!isNonemptyString(expect.file)) {
          problems.push(`${where}.expect.file must be a nonempty string`);
        }
        if (!isPositiveInteger(expect.line)) {
          problems.push(`${where}.expect.line must be a positive integer`);
        }
        if (!Array.isArray(expect.fragments) || expect.fragments.length === 0) {
          problems.push(`${where}.expect must have nonempty fragments`);
        } else if (!expect.fragments.every(isNonemptyString)) {
          problems.push(`${where}.expect fragment must be a nonempty string`);
        }
      }
    }
    if (entry.castScanExemption !== undefined) {
      const exemption = entry.castScanExemption;
      if (exemption === null || typeof exemption !== "object") {
        problems.push(`${where}.castScanExemption must be an object`);
      } else {
        if (!isNonemptyString(exemption.kind)) {
          problems.push(
            `${where}.castScanExemption.kind must be a nonempty string`,
          );
        }
        if (!isPositiveInteger(exemption.line)) {
          problems.push(
            `${where}.castScanExemption.line must be a positive integer`,
          );
        }
        if (!isNonemptyString(exemption.reason)) {
          problems.push(
            `${where}.castScanExemption.reason must be a nonempty string`,
          );
        }
      }
    }
  }
  const byId = new Map(
    cases
      .filter((entry) => entry !== null && typeof entry === "object")
      .map((entry) => [entry.id, entry]),
  );
  for (const entry of cases) {
    if (entry === null || typeof entry !== "object") continue;
    const where = `case ${entry.id}`;
    if (entry.control === undefined) {
      if (entry.kind === "reject" && !UNCONTROLLED_REJECTS.has(entry.id)) {
        problems.push(`${where} must name an accept-kind control`);
      }
      continue;
    }
    if (!isNonemptyString(entry.control)) {
      problems.push(`${where} control must be a nonempty string`);
      continue;
    }
    const control = byId.get(entry.control);
    if (control === undefined) {
      problems.push(`${where} references missing case ${entry.control}`);
    } else if (control.kind !== "accept") {
      problems.push(`${where} must reference an accept-kind control`);
    }
  }
  return problems;
}

/**
 * Classifies one synchronous build result before its diagnostics are read.
 *
 * `ok` means the compiler exited normally with status 0. `failed` means it
 * exited normally with a positive status, so its output may describe a type or
 * syntax rejection. `abnormal` means a signal, a missing status, or any status
 * that cannot be attributed to a finished compiler; its output may resemble a
 * rejection and must never satisfy one, and the caller reports the status,
 * signal, and complete output rather than interpreting them.
 */
export function classifyBuild(result) {
  const { exitCode, signalCode } = result ?? {};
  if (signalCode !== null && signalCode !== undefined) {
    return { outcome: "abnormal", reason: `signal ${signalCode}` };
  }
  if (!Number.isInteger(exitCode)) {
    return {
      outcome: "abnormal",
      reason: `no usable exit status (${String(exitCode)})`,
    };
  }
  if (exitCode === 0) return { outcome: "ok" };
  if (exitCode > 0) return { outcome: "failed" };
  return { outcome: "abnormal", reason: `unexpected exit status ${exitCode}` };
}
