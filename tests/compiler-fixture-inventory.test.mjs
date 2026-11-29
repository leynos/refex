/**
@file Inventory, setup, and build-result tests for the compiler-fixture suite.

Owns the controls for `support/compiler-fixture-matching.mjs` that decide
whether a run may proceed: the inventory is nonempty, unique, and well formed,
lists exactly the files present, and throws before any case compiles when it
does not. It also proves that a build result is classified and evaluated
before its output is read, so a signalled or status-less run whose output
matches still cannot satisfy a rejection. The runner itself is exercised in a
disposable copy for a malformed inventory and an unlisted fixture, which
proves the module-load ordering rather than only the helpers. fast-check
properties cover the total partition of generated results.
*/

import { describe, expect, test } from "bun:test";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fc from "fast-check";
import {
  classifyBuild,
  evaluateCaseBuild,
  requireMatchingFiles,
  requireValidCases,
  validateCases,
} from "./support/compiler-fixture-matching.mjs";

const fixtureRoot = "tests/fixtures/compiler/fx-surface";
const runnerPath = "tests/compiler-fixtures.test.mjs";
const supportPath = "tests/support/compiler-fixture-matching.mjs";

/** Copies the runner, its support module, and its data into a disposable root. */
function copyRunnerFixture() {
  const root = mkdtempSync(join(tmpdir(), "refex-runner-"));
  cpSync(fixtureRoot, join(root, fixtureRoot), { recursive: true });
  mkdirSync(join(root, "tests/support"), { recursive: true });
  cpSync(supportPath, join(root, supportPath));
  cpSync(runnerPath, join(root, runnerPath));
  return root;
}

/** Runs the copied fixture runner and returns its status and output. */
function runCopiedRunner(root) {
  const result = Bun.spawnSync([process.execPath, "test", runnerPath], {
    cwd: root,
    timeout: 60_000,
  });
  return {
    exitCode: result.exitCode,
    output: `${result.stdout.toString()}${result.stderr.toString()}`,
  };
}

/** Reads the committed inventory for the well-formedness control. */
const committedMetadata = () =>
  JSON.parse(readFileSync(`${fixtureRoot}/cases.json`, "utf8"));

// A compact diagnostic block in the pinned compiler's shape, without ANSI
// colour. The parser and matcher are exercised on the full coloured block in
// `compiler-fixture-matching.test.mjs`; here it only supplies matching output.
const MATCHING_OUTPUT = `
  We've found a bug for you!
  /tmp/refex-fixtures-probe/src/Case.res:2:11-12

  This can't be called, it's not a function.
  The function has type: "IO-Refex".t<int, string>
`;

const MATCHING_EXPECT = {
  file: "Case.res",
  line: 2,
  fragments: [
    "This can't be called, it's not a function.",
    "The function has type:",
  ],
};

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
    expect(validateCases(committedMetadata())).toEqual([]);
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

describe("requireMatchingFiles", () => {
  const present = ["cases/accept-a.res", "cases/reject-a.res"];

  test("accepts an inventory that lists exactly the files present", () => {
    expect(() =>
      requireMatchingFiles(controlledPair().cases, present),
    ).not.toThrow();
  });

  test("rejects a listed file that is absent", () => {
    expect(() =>
      requireMatchingFiles(controlledPair().cases, ["cases/accept-a.res"]),
    ).toThrow(/disagree/);
  });

  test("rejects a present file that is unlisted", () => {
    expect(() =>
      requireMatchingFiles(controlledPair().cases, [
        ...present,
        "cases/unlisted.res",
      ]),
    ).toThrow(/disagree/);
  });
});

describe("fixture runner setup", () => {
  test("fails before compiling when an unlisted fixture is present", () => {
    const root = copyRunnerFixture();
    try {
      writeFileSync(
        join(root, fixtureRoot, "cases/unlisted.res"),
        "/** Unlisted. */\nlet x = 1\n",
      );
      const { exitCode, output } = runCopiedRunner(root);
      expect(exitCode).not.toBe(0);
      expect(output).toContain("cases.json and the cases directory disagree");
      expect(output).not.toContain("case requirements-complete");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("fails before compiling when the inventory is malformed", () => {
    const root = copyRunnerFixture();
    try {
      const metadataPath = join(root, fixtureRoot, "cases.json");
      const metadata = JSON.parse(readFileSync(metadataPath, "utf8"));
      delete metadata.cases[0].title;
      writeFileSync(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`);
      const { exitCode, output } = runCopiedRunner(root);
      expect(exitCode).not.toBe(0);
      expect(output).toContain("cases.json is malformed");
      expect(output).not.toContain("case requirements-complete");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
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

describe("evaluateCaseBuild", () => {
  const failed = (output) => ({ exitCode: 1, signalCode: null, output });

  test("accepts a normal successful build", () => {
    expect(
      evaluateCaseBuild({ exitCode: 0, signalCode: null, output: "" }, null),
    ).toBe("accepted");
  });

  test("accepts a normal failure that matches the expectation", () => {
    expect(evaluateCaseBuild(failed(MATCHING_OUTPUT), MATCHING_EXPECT)).toBe(
      "rejected",
    );
  });

  test("reports a normal failure that does not match", () => {
    expect(
      evaluateCaseBuild(failed(MATCHING_OUTPUT), {
        ...MATCHING_EXPECT,
        line: 3,
      }),
    ).toBe("unexpected");
  });

  test("treats a failure with no expectation as unexpected", () => {
    expect(evaluateCaseBuild(failed(MATCHING_OUTPUT), null)).toBe("unexpected");
  });

  test("refuses a signalled run whose output matches", () => {
    expect(() =>
      evaluateCaseBuild(
        { exitCode: null, signalCode: "SIGKILL", output: MATCHING_OUTPUT },
        MATCHING_EXPECT,
      ),
    ).toThrow(/SIGKILL/);
  });

  test("refuses a status-less run whose output matches", () => {
    expect(() =>
      evaluateCaseBuild(
        { exitCode: null, signalCode: null, output: MATCHING_OUTPUT },
        MATCHING_EXPECT,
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
