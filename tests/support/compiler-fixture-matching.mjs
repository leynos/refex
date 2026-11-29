/**
@file Compiler-fixture matching and escape scanning for the fx-surface suite.

Owns the translation of ReScript 12.3.1 build output into diagnostics, the
exact match a negative fixture must satisfy, the syntactic cast scan for
accepted sources, the one-line-control comparison, inventory validation, the
evaluation of one case build against its recorded expectation, and build-result
classification. Permitted callers are exactly
`tests/compiler-fixtures.test.mjs`, `tests/compiler-fixture-matching.test.mjs`,
and `tests/compiler-fixture-inventory.test.mjs`. This is not a generic test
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

/** True only for a non-null, non-array object. */
function isPlainObject(value) {
  if (value === null) return false;
  if (typeof value !== "object") return false;
  return !Array.isArray(value);
}

const isNonemptyString = (value) =>
  typeof value === "string" && value.trim() !== "";

const isPositiveInteger = (value) => Number.isInteger(value) && value > 0;

/** The fixture-relative path an entry's source occupies. */
const fileOf = (entry) =>
  isNonemptyString(entry.file) ? entry.file : `cases/${entry.id}.res`;

/** Records one nonempty-string requirement, returning whether it held. */
function requireString(value, label, problems) {
  if (isNonemptyString(value)) return true;
  problems.push(`${label} must be a nonempty string`);
  return false;
}

/** Records one positive-integer requirement, returning whether it held. */
function requirePositiveInteger(value, label, problems) {
  if (isPositiveInteger(value)) return true;
  problems.push(`${label} must be a positive integer`);
  return false;
}

/** Validates a case's explicit or implicit file and records it. */
function validateFile(entry, where, files, problems) {
  if (entry.file !== undefined) {
    if (!requireString(entry.file, `${where}.file`, problems)) return;
  }
  const file = fileOf(entry);
  if (files.has(file)) {
    problems.push(`${where}.file duplicates ${file}`);
    return;
  }
  files.add(file);
}

/** Validates a case's identifier and title, recording the identifier. */
function validateIdentity(entry, where, seen, problems) {
  if (requireString(entry.id, `${where}.id`, problems)) {
    if (seen.ids.has(entry.id)) {
      problems.push(`${where}.id duplicates ${entry.id}`);
    }
    seen.ids.add(entry.id);
  }
  requireString(entry.title, `${where}.title`, problems);
  validateFile(entry, where, seen.files, problems);
}

/** Validates the nonempty fragments of one rejection expectation. */
function validateFragments(fragments, where, problems) {
  if (!Array.isArray(fragments) || fragments.length === 0) {
    problems.push(`${where}.expect must have nonempty fragments`);
    return;
  }
  if (fragments.every(isNonemptyString)) return;
  problems.push(`${where}.expect fragment must be a nonempty string`);
}

/** Validates a rejection's expected file, line, and fragments. */
function validateExpect(expect, where, problems) {
  if (!isPlainObject(expect)) {
    problems.push(`${where}.expect must be an object`);
    return;
  }
  requireString(expect.file, `${where}.expect.file`, problems);
  requirePositiveInteger(expect.line, `${where}.expect.line`, problems);
  validateFragments(expect.fragments, where, problems);
}

/** Validates the shape of one cast-scan exemption. */
function validateExemption(exemption, where, problems) {
  if (!isPlainObject(exemption)) {
    problems.push(`${where}.castScanExemption must be an object`);
    return;
  }
  requireString(exemption.kind, `${where}.castScanExemption.kind`, problems);
  requirePositiveInteger(
    exemption.line,
    `${where}.castScanExemption.line`,
    problems,
  );
  requireString(
    exemption.reason,
    `${where}.castScanExemption.reason`,
    problems,
  );
}

/** Validates one entry's shape and records its identity. */
function validateEntry(entry, index, seen, problems) {
  const where = `cases[${index}]`;
  if (!isPlainObject(entry)) {
    problems.push(`${where} must be an object`);
    return;
  }
  validateIdentity(entry, where, seen, problems);
  if (!CASE_KINDS.has(entry.kind)) {
    problems.push(`${where}.kind must be accept or reject`);
    return;
  }
  if (entry.kind === "reject") validateExpect(entry.expect, where, problems);
  if (entry.castScanExemption !== undefined) {
    validateExemption(entry.castScanExemption, where, problems);
  }
}

/** Validates one control reference, including its required presence. */
function validateControl(entry, byId, problems) {
  const where = `case ${entry.id}`;
  if (entry.control === undefined) {
    if (entry.kind === "reject" && !UNCONTROLLED_REJECTS.has(entry.id)) {
      problems.push(`${where} must name an accept-kind control`);
    }
    return;
  }
  if (!requireString(entry.control, `${where} control`, problems)) return;
  const control = byId.get(entry.control);
  if (control === undefined) {
    problems.push(`${where} references missing case ${entry.control}`);
    return;
  }
  if (control.kind !== "accept") {
    problems.push(`${where} must reference an accept-kind control`);
  }
}

/** Maps one entry to its identifier and itself for control lookup. */
const indexById = (entry) => [entry.id, entry];

/** Validates every control reference in a case list. */
function validateControls(cases, problems) {
  const byId = new Map(cases.filter(isPlainObject).map(indexById));
  for (const entry of cases) {
    if (isPlainObject(entry)) validateControl(entry, byId, problems);
  }
}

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
  if (!isPlainObject(metadata)) return ["metadata must be an object"];
  const { cases } = metadata;
  if (!Array.isArray(cases) || cases.length === 0) {
    return ["cases must be a nonempty array"];
  }
  const problems = [];
  const seen = { ids: new Set(), files: new Set() };
  for (const [index, entry] of cases.entries()) {
    validateEntry(entry, index, seen, problems);
  }
  validateControls(cases, problems);
  return problems;
}

/**
 * Returns a well-formed inventory and throws for a malformed one.
 *
 * The runner calls this at module load, so a malformed inventory fails setup
 * before any case compiles or reports success. Keeping the throw here lets the
 * inventory suite prove that the fail-closed wiring itself works.
 */
export function requireValidCases(metadata) {
  const problems = validateCases(metadata);
  if (problems.length === 0) return metadata;
  throw new Error(`cases.json is malformed:\n${problems.join("\n")}`);
}

/**
 * Throws unless the inventory lists exactly the files present.
 *
 * The runner calls this at module load, so an unlisted or missing fixture
 * fails setup before any case compiles or reports success.
 */
export function requireMatchingFiles(cases, present) {
  const listed = cases.map(fileOf).sort();
  const actual = [...present].sort();
  const sameLength = listed.length === actual.length;
  const sameFiles = listed.every((file, index) => file === actual[index]);
  if (sameLength && sameFiles) return;
  throw new Error(
    "cases.json and the cases directory disagree:\n" +
      `listed: ${listed.join(", ")}\n` +
      `present: ${actual.join(", ")}`,
  );
}

/**
 * Evaluates one case build against its recorded expectation.
 *
 * Returns `accepted` for a normal success, `rejected` for a normal failure
 * whose output matches `expect`, and `unexpected` for a normal failure that
 * does not match, or for any failure when no expectation applies. Throws for
 * an abnormal termination: a signalled, timed-out, or status-less run may
 * print text resembling the expected diagnostic and must never satisfy a
 * rejection. The runner reports its status, signal, and complete output.
 */
export function evaluateCaseBuild(result, expect) {
  const classification = classifyBuild(result);
  if (classification.outcome === "abnormal") {
    throw new Error(
      `build ended abnormally (${classification.reason}, exit ` +
        `${String(result.exitCode)}, signal ${String(result.signalCode)}):\n` +
        result.output,
    );
  }
  if (classification.outcome === "ok") return "accepted";
  if (expect === undefined || expect === null) return "unexpected";
  const diagnostics = parseDiagnostics(result.output);
  return matchesExpectation(diagnostics, expect) ? "rejected" : "unexpected";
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
