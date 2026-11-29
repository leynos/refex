/**
@file Unit tests for the compiler-fixture matcher and escape scan.

Owns the negative controls for `support/compiler-fixture-matching.mjs`: a
wrong file, a wrong line, a missing fragment, an added warning block, and two
error blocks must each reject; a seeded `Obj.magic`, a bare `:>`, and the
`fx-add-requirement` source without its exemption must each be flagged. The
captured diagnostics use the real ReScript 12.3.1 text shapes, including ANSI
colour, so the parser is exercised on what the compiler actually prints.

The suite also proves the fail-closed wiring rather than only its parts: a
signalled or status-less build whose output matches still cannot satisfy a
rejection, a malformed inventory throws before setup, and fast-check
properties cover the build classification and the one-line comparison over
generated inputs.
*/

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import fc from "fast-check";
import {
  classifyBuild,
  differsByOneLine,
  evaluateCaseBuild,
  matchesExpectation,
  parseDiagnostics,
  requireValidCases,
  scanForCasts,
  validateCases,
} from "./support/compiler-fixture-matching.mjs";

const ESC = "\u001b";
const RED = `${ESC}[1;31m`;
const CYAN = `${ESC}[36m`;
const DIM = `${ESC}[2m`;
const RESET = `${ESC}[0m`;

const errorBlock = `
  ${RED}We've found a bug for you!${RESET}
  ${CYAN}/tmp/refex-fixtures-probe/src/Case.res${RESET}:${DIM}2:11-12${RESET}

  1 ${DIM}│${RESET} let io: Refex.IO.t<int, string> = Refex.IO.succeed(1)
  2 ${DIM}│${RESET} let bad = io()
  3 ${DIM}│${RESET}

  This can't be called, it's not a function.
  The function has type: \\"IO-Refex".t<int, string>
`;

const warningBlock = `
  ${RED}Warning number 44${RESET} (configured as error)
  ${CYAN}/tmp/refex-fixtures-probe/src/GuideSnippets.res${RESET}:${DIM}1:1-10${RESET}

  1 ${DIM}│${RESET} open Refex

  this open statement shadows the module identifier Fx (which is later used)
`;

const plainWarningBlock = `
  ${RED}Warning number 44${RESET}
  ${CYAN}/tmp/refex-fixtures-probe/src/GuideSnippets.res${RESET}:${DIM}1:1-10${RESET}

  1 ${DIM}│${RESET} open Refex

  this open statement shadows the module identifier Fx (which is later used)
`;

const syntaxBlock = `
  ${RED}Syntax error!${RESET}
  ${CYAN}/tmp/refex-fixtures-probe/src/Case.res${RESET}:${DIM}2:14${RESET}

  1 ${DIM}│${RESET} let io: Refex.IO.t<int, string> = Refex.IO.succeed(1)
  2 ${DIM}│${RESET} let bad = io(]
  3 ${DIM}│${RESET}

  I'm not sure what to parse here when looking at "]".
`;

const errorExpectation = {
  file: "Case.res",
  line: 2,
  fragments: [
    "This can't be called, it's not a function.",
    "The function has type:",
  ],
};

/** Reads one file from the compiler-fixture directory as UTF-8 text. */
const fixture = (path) =>
  readFileSync(`tests/fixtures/compiler/fx-surface/${path}`, "utf8");

describe("parseDiagnostics", () => {
  test("splits every header kind and strips ANSI and line breaks", () => {
    const diagnostics = parseDiagnostics(
      `${errorBlock}${warningBlock}${syntaxBlock}`,
    );
    expect(diagnostics.map(({ kind }) => kind)).toEqual([
      "error",
      "warning",
      "syntax",
    ]);
    expect(diagnostics.map(({ file }) => file)).toEqual([
      "Case.res",
      "GuideSnippets.res",
      "Case.res",
    ]);
    expect(diagnostics.map(({ line }) => line)).toEqual([2, 1, 2]);
    for (const diagnostic of diagnostics) {
      expect(diagnostic.text).not.toContain(ESC);
      expect(diagnostic.text).not.toContain("\n");
    }
    expect(diagnostics[0].text).toContain(
      "This can't be called, it's not a function. The function has type:",
    );
  });

  test("counts a warning header with or without the promoted suffix", () => {
    const diagnostics = parseDiagnostics(`${warningBlock}${plainWarningBlock}`);
    expect(diagnostics.map(({ kind }) => kind)).toEqual(["warning", "warning"]);
  });

  test("ignores build prologue and keeps the trailing summary", () => {
    const diagnostics = parseDiagnostics(
      `Cleaned 0/24\nParsed 1 source files\nCompiled 1 modules\n${errorBlock}\nIncremental build failed. Error:   Failed to Compile. See Errors Above\n`,
    );
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0].text).toContain("Incremental build failed.");
  });
});

describe("matchesExpectation", () => {
  test("accepts the captured error shape", () => {
    expect(
      matchesExpectation(parseDiagnostics(errorBlock), errorExpectation),
    ).toBe(true);
  });

  test("rejects a wrong file", () => {
    expect(
      matchesExpectation(parseDiagnostics(errorBlock), {
        ...errorExpectation,
        file: "Other.res",
      }),
    ).toBe(false);
  });

  test("rejects a wrong line", () => {
    expect(
      matchesExpectation(parseDiagnostics(errorBlock), {
        ...errorExpectation,
        line: 3,
      }),
    ).toBe(false);
  });

  test("rejects a missing fragment", () => {
    expect(
      matchesExpectation(parseDiagnostics(errorBlock), {
        ...errorExpectation,
        fragments: [...errorExpectation.fragments, "not present"],
      }),
    ).toBe(false);
  });

  test("rejects an added warning block", () => {
    expect(
      matchesExpectation(
        parseDiagnostics(`${warningBlock}${errorBlock}`),
        errorExpectation,
      ),
    ).toBe(false);
  });

  test("rejects an unpromoted warning beside the expected error", () => {
    expect(
      matchesExpectation(
        parseDiagnostics(`${plainWarningBlock}${errorBlock}`),
        errorExpectation,
      ),
    ).toBe(false);
  });

  test("rejects two error blocks", () => {
    expect(
      matchesExpectation(
        parseDiagnostics(`${errorBlock}${errorBlock}`),
        errorExpectation,
      ),
    ).toBe(false);
  });

  test("rejects a syntax error that keeps the same file and line", () => {
    expect(
      matchesExpectation(parseDiagnostics(syntaxBlock), errorExpectation),
    ).toBe(false);
  });

  test("rejects a syntax error carrying the expected fragments", () => {
    const disguised = syntaxBlock.replace(
      'I\'m not sure what to parse here when looking at "]".',
      "This can't be called, it's not a function. The function has type:",
    );
    expect(
      matchesExpectation(parseDiagnostics(disguised), errorExpectation),
    ).toBe(false);
  });

  test("rejects a promoted warning carrying the expected fragments", () => {
    const disguised = warningBlock
      .replace("GuideSnippets.res", "Case.res")
      .replace(":1:1-10", ":2:14")
      .replace(
        "this open statement shadows the module identifier Fx (which is later used)",
        "This can't be called, it's not a function. The function has type:",
      );
    expect(
      matchesExpectation(parseDiagnostics(disguised), errorExpectation),
    ).toBe(false);
  });
});

describe("scanForCasts", () => {
  test("flags each seeded escape", () => {
    const kinds = (source) => scanForCasts(source).map(({ kind }) => kind);
    expect(kinds("let bad = Obj.magic(value)")).toEqual(["Obj.magic"]);
    expect(kinds("let bad = (value :> other)")).toEqual([":>"]);
    expect(kinds("let bad = %identity")).toEqual(["%identity"]);
    expect(kinds("let bad = %raw(`value`)")).toEqual(["%raw"]);
    expect(kinds('external bad: int => int = "bad"')).toEqual(["external"]);
  });

  test("reports the line and text of a bare coercion", () => {
    const findings = scanForCasts("let a = 1\nlet b = (x :> y)\n");
    expect(
      findings.map(({ kind, line, text }) => ({ kind, line, text })),
    ).toEqual([{ kind: ":>", line: 2, text: "let b = (x :> y)" }]);
  });

  test("accepts a source with no escape", () => {
    expect(scanForCasts("let good = 1\n")).toEqual([]);
  });

  test("flags the fx-add-requirement variance witness", () => {
    expect(
      scanForCasts(fixture("cases/fx-add-requirement.res")).map(
        ({ kind, line }) => ({ kind, line }),
      ),
    ).toEqual([{ kind: ":>", line: 6 }]);
  });

  test("flags the fx-widen-result result coercion", () => {
    expect(
      scanForCasts(fixture("cases/fx-widen-result.res")).map(
        ({ kind, line }) => ({ kind, line }),
      ),
    ).toEqual([{ kind: ":>", line: 8 }]);
  });

  test("only the two declared variance witnesses carry an exemption", () => {
    const metadata = JSON.parse(fixture("cases.json"));
    expect(
      metadata.cases
        .filter((entry) => entry.castScanExemption)
        .map(({ id, castScanExemption: { kind, line, reason } }) => ({
          id,
          kind,
          line,
          hasReason: reason.length > 0,
        })),
    ).toEqual([
      { id: "fx-add-requirement", kind: ":>", line: 6, hasReason: true },
      { id: "fx-widen-result", kind: ":>", line: 8, hasReason: true },
    ]);
  });
});

describe("differsByOneLine", () => {
  test("accepts exactly one differing line", () => {
    expect(differsByOneLine("a\nb\n", "a\nc\n")).toBe(true);
  });

  test("rejects identical sources", () => {
    expect(differsByOneLine("a\nb\n", "a\nb\n")).toBe(false);
  });

  test("rejects two differing lines", () => {
    expect(differsByOneLine("a\nb\n", "c\nd\n")).toBe(false);
  });

  test("rejects a different line count", () => {
    expect(differsByOneLine("a\nb\n", "a\nb\nc\n")).toBe(false);
  });

  test("accepts the real fx-apply-io control pair", () => {
    expect(
      differsByOneLine(
        fixture("cases/fx-apply-io.res"),
        fixture("cases/fx-hold-io.res"),
      ),
    ).toBe(true);
  });
});

/** A minimal well-formed inventory that individual tests mutate. */
const controlledPair = () => ({
  cases: [
    {
      id: "reject-a",
      kind: "reject",
      title: "given a mismatch, when it compiles, then it is rejected",
      control: "accept-a",
      expect: { file: "Case.res", line: 2, fragments: ["This has type:"] },
    },
    {
      id: "accept-a",
      kind: "accept",
      title: "given a match, when it compiles, then it succeeds",
    },
  ],
});

/** Joins the problems so a test can assert on the violated rule. */
const problemsOf = (metadata) => validateCases(metadata).join("; ");

describe("validateCases", () => {
  test("accepts the committed metadata", () => {
    expect(validateCases(JSON.parse(fixture("cases.json")))).toEqual([]);
  });

  test("accepts a minimal controlled pair", () => {
    expect(validateCases(controlledPair())).toEqual([]);
  });

  test("rejects metadata that is not an object", () => {
    expect(problemsOf(null)).toContain("metadata must be an object");
    expect(problemsOf([])).toContain("metadata must be an object");
  });

  test("rejects an empty or missing case list", () => {
    expect(problemsOf({ cases: [] })).toContain("nonempty array");
    expect(problemsOf({})).toContain("nonempty array");
  });

  test("rejects a duplicate identifier", () => {
    const metadata = controlledPair();
    metadata.cases.push({
      id: "accept-a",
      kind: "accept",
      title: "given a duplicate, when it is listed, then it is rejected",
    });
    expect(problemsOf(metadata)).toContain("duplicates accept-a");
  });

  test("rejects a duplicate file", () => {
    const metadata = controlledPair();
    metadata.cases.push({
      id: "accept-b",
      kind: "accept",
      title: "given a shared file, when it is listed, then it is rejected",
      file: "cases/reject-a.res",
    });
    expect(problemsOf(metadata)).toContain("duplicates cases/reject-a.res");
  });

  test("rejects a case without a title", () => {
    const metadata = controlledPair();
    delete metadata.cases[1].title;
    expect(problemsOf(metadata)).toContain("title must be a nonempty string");
  });

  test("rejects an unsupported kind", () => {
    const metadata = controlledPair();
    metadata.cases[1].kind = "warning";
    expect(problemsOf(metadata)).toContain("kind must be accept or reject");
  });

  test("rejects a rejection that names no control", () => {
    const metadata = controlledPair();
    delete metadata.cases[0].control;
    expect(problemsOf(metadata)).toContain("must name an accept-kind control");
  });

  test("allows the named wrong-reason control to name no control", () => {
    const metadata = controlledPair();
    metadata.cases[0].id = "wrong-reason-control";
    delete metadata.cases[0].control;
    expect(validateCases(metadata)).toEqual([]);
  });

  test("rejects a control that names a missing case", () => {
    const metadata = controlledPair();
    metadata.cases[0].control = "absent";
    expect(problemsOf(metadata)).toContain("references missing case absent");
  });

  test("rejects a control that is not an accept case", () => {
    const metadata = controlledPair();
    metadata.cases[0].control = "reject-b";
    metadata.cases.push({
      id: "reject-b",
      kind: "reject",
      title: "given a second mismatch, when it compiles, then it is rejected",
      control: "accept-a",
      expect: { file: "Case.res", line: 3, fragments: ["expected"] },
    });
    expect(problemsOf(metadata)).toContain("must reference an accept-kind");
  });

  test("rejects a rejection with no expected fragments", () => {
    const metadata = controlledPair();
    metadata.cases[0].expect.fragments = [];
    expect(problemsOf(metadata)).toContain("nonempty fragments");
  });

  test("rejects an empty expected fragment", () => {
    const metadata = controlledPair();
    metadata.cases[0].expect.fragments = ["  "];
    expect(problemsOf(metadata)).toContain("fragment must be a nonempty");
  });

  test("rejects a malformed expectation location", () => {
    const metadata = controlledPair();
    metadata.cases[0].expect.file = "";
    metadata.cases[0].expect.line = 0;
    const problems = problemsOf(metadata);
    expect(problems).toContain("expect.file must be a nonempty string");
    expect(problems).toContain("expect.line must be a positive integer");
  });

  test("rejects a malformed cast-scan exemption", () => {
    const metadata = controlledPair();
    metadata.cases[1].castScanExemption = { kind: "", line: 0, reason: "" };
    const problems = problemsOf(metadata);
    expect(problems).toContain("castScanExemption.kind must be a nonempty");
    expect(problems).toContain("castScanExemption.line must be a positive");
    expect(problems).toContain("castScanExemption.reason must be a nonempty");
  });
});

describe("classifyBuild", () => {
  test("classifies a normal successful compiler run", () => {
    expect(classifyBuild({ exitCode: 0, signalCode: null })).toEqual({
      outcome: "ok",
    });
  });

  test("classifies a normal failed compiler run", () => {
    expect(classifyBuild({ exitCode: 1, signalCode: null })).toEqual({
      outcome: "failed",
    });
  });

  test("classifies a signalled run as abnormal", () => {
    const classified = classifyBuild({ exitCode: null, signalCode: "SIGKILL" });
    expect(classified.outcome).toBe("abnormal");
    expect(classified.reason).toContain("SIGKILL");
  });

  test("classifies a missing exit status as abnormal", () => {
    expect(classifyBuild({ exitCode: null, signalCode: null }).outcome).toBe(
      "abnormal",
    );
  });
});

describe("requireValidCases", () => {
  test("returns a well-formed inventory", () => {
    const metadata = controlledPair();
    expect(requireValidCases(metadata)).toBe(metadata);
  });

  test("throws before any case compiles for a malformed inventory", () => {
    expect(() => requireValidCases({ cases: [] })).toThrow(
      /cases\.json is malformed/,
    );
  });
});

describe("evaluateCaseBuild", () => {
  const failed = (output) => ({ exitCode: 1, signalCode: null, output });

  test("accepts a normal successful build", () => {
    expect(
      evaluateCaseBuild({ exitCode: 0, signalCode: null, output: "" }, null),
    ).toBe("accepted");
  });

  test("accepts a normal failure that matches the expectation", () => {
    expect(evaluateCaseBuild(failed(errorBlock), errorExpectation)).toBe(
      "rejected",
    );
  });

  test("reports a normal failure that does not match", () => {
    expect(
      evaluateCaseBuild(failed(errorBlock), {
        ...errorExpectation,
        line: 3,
      }),
    ).toBe("unexpected");
  });

  test("treats a failure with no expectation as unexpected", () => {
    expect(evaluateCaseBuild(failed(errorBlock), null)).toBe("unexpected");
  });

  test("refuses a signalled run whose output matches", () => {
    expect(() =>
      evaluateCaseBuild(
        { exitCode: null, signalCode: "SIGKILL", output: errorBlock },
        errorExpectation,
      ),
    ).toThrow(/SIGKILL/);
  });

  test("refuses a status-less run whose output matches", () => {
    expect(() =>
      evaluateCaseBuild(
        { exitCode: null, signalCode: null, output: errorBlock },
        errorExpectation,
      ),
    ).toThrow(/ended abnormally/);
  });
});

describe("classifyBuild properties", () => {
  const EXIT_CODE = fc.oneof(
    fc.integer(),
    fc.constantFrom(null, undefined, 0.5, Number.NaN, "0"),
  );
  const SIGNAL_CODE = fc.oneof(
    fc.constantFrom(null, undefined),
    fc.constantFrom("SIGKILL", "SIGTERM", "SIGINT"),
  );

  test("partitions every generated build result", () => {
    fc.assert(
      fc.property(EXIT_CODE, SIGNAL_CODE, (exitCode, signalCode) => {
        const { outcome } = classifyBuild({ exitCode, signalCode });
        if (signalCode !== null && signalCode !== undefined) {
          return outcome === "abnormal";
        }
        if (!Number.isInteger(exitCode)) return outcome === "abnormal";
        if (exitCode === 0) return outcome === "ok";
        if (exitCode > 0) return outcome === "failed";
        return outcome === "abnormal";
      }),
    );
  });
});

describe("differsByOneLine properties", () => {
  const SOURCE_LINE = fc
    .string({ maxLength: 12 })
    .map((line) => line.replaceAll("\n", ""));

  test("detects exactly one edited line", () => {
    fc.assert(
      fc.property(
        fc.array(SOURCE_LINE, { minLength: 1, maxLength: 6 }),
        fc.nat(),
        (lines, position) => {
          const index = position % lines.length;
          const changed = lines.map((line, at) =>
            at === index ? `${line}x` : line,
          );
          const left = `${lines.join("\n")}\n`;
          const right = `${changed.join("\n")}\n`;
          return differsByOneLine(left, right) && !differsByOneLine(left, left);
        },
      ),
    );
  });

  test("rejects two edited lines", () => {
    fc.assert(
      fc.property(
        fc.array(SOURCE_LINE, { minLength: 2, maxLength: 6 }),
        fc.nat(),
        (lines, position) => {
          const first = position % lines.length;
          const second = (first + 1) % lines.length;
          const changed = lines.map((line, at) =>
            at === first || at === second ? `${line}x` : line,
          );
          return !differsByOneLine(
            `${lines.join("\n")}\n`,
            `${changed.join("\n")}\n`,
          );
        },
      ),
    );
  });
});
