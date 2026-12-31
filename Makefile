SHELL := bash
.DEFAULT_GOAL := help

BUN ?= bun
RESCRIPT = $(BUN) run --bun rescript
BIOME = $(BUN) run --bun biome
# --dot lints Markdown under dot-directories such as .github, matching the
# coverage of the replaced markdownlint-cli2 default. `.markdownlint.jsonc`
# supplies the rule policy and `.markdownlintignore` the exclusions.
MDLINT = $(BUN) run --bun markdownlint --dot
MDTABLEFIX ?= mdtablefix
MDTABLEFIX_RULES = --git --include-untracked --wrap --renumber --breaks --ellipsis --fences
UV ?= uv
# Defaults, not overrides. A CI provisioner such as astral-sh/setup-uv exports
# UV_CACHE_DIR and fails its post-job cache save when uv wrote somewhere else,
# so the environment must win where it supplies a location.
UV_CACHE_DIR ?= .uv-cache
UV_TOOL_DIR ?= .uv-tools
# The spelling baseline requires a release tag at or above v0.1.3.
TYPOS_CONFIG_BUILDER_VERSION ?= v0.1.4
TYPOS_CONFIG_BUILDER = UV_CACHE_DIR=$(UV_CACHE_DIR) UV_TOOL_DIR=$(UV_TOOL_DIR) \
	$(UV) tool run --python 3.14.7 --from \
	"git+https://github.com/leynos/typos-config-builder.git@$(TYPOS_CONFIG_BUILDER_VERSION)" \
	typos-config-builder
# One list for the formatter and its check, so a checked path is always a
# formatted path. The fixture globs are explicit because `**` is not portable.
RES_FILES = src/*.res src/*.resi tests/*.res \
	tests/fixtures/compiler/fx-surface/base/*.res \
	tests/fixtures/compiler/fx-surface/base/*.resi \
	tests/fixtures/compiler/fx-surface/cases/*.res

.PHONY: help install build watch clean fmt check-fmt check-generated typecheck lint yamllint actionlint \
	test coverage markdownlint spelling docs-check package-check audit all

help: ## List contributor entrypoints
	@awk 'BEGIN {FS = ":.*## "} /^[a-z-]+:.*## / {printf "%-20s %s\n", $$1, $$2}' Makefile

install: ## Install exactly the committed dependency graph
	$(BUN) install --frozen-lockfile

build: ## Compile the ReScript project, including dev-source tests
	$(RESCRIPT) build

watch: ## Rebuild ReScript when source changes
	$(RESCRIPT) watch

clean: ## Remove compiler output and coverage artefacts
	$(RESCRIPT) clean
	rm -rf coverage

fmt: ## Apply canonical ReScript, support-file and Markdown formatting
	$(RESCRIPT) format $(RES_FILES)
	$(BIOME) format --write .
	$(MDTABLEFIX) --in-place $(MDTABLEFIX_RULES)
	$(MDLINT) --fix "**/*.md"

check-fmt: ## Check formatting without rewriting source
	$(RESCRIPT) format --check $(RES_FILES)
	$(BIOME) check --linter-enabled=false --assist-enabled=false .
	$(MDTABLEFIX) --check $(MDTABLEFIX_RULES)

check-generated: ## Build and reject missing, untracked or stale production JavaScript
	+$(MAKE) build
	$(BUN) scripts/check-generated.mjs

typecheck: ## Compile every source with project warnings treated as errors
	$(RESCRIPT) build

lint: yamllint actionlint ## Enforce compiler and authored support-file static checks
	+$(MAKE) typecheck
	$(BIOME) lint .

test: ## Compile and explicitly execute the ReScript and JavaScript suites
	+$(MAKE) build
	$(BUN) test ./tests/FxSequencing.test.res.mjs \
		./tests/FxEnvironment.test.res.mjs ./tests/IO.test.res.mjs \
		./tests/IoLaws.test.res.mjs ./tests/FxLaws.test.res.mjs \
		./tests/FxAgreement.test.res.mjs ./tests/FxEnvironmentLaws.test.res.mjs \
		./tests/consumer.test.mjs \
		./tests/compiler-fixture-inventory.test.mjs \
		./tests/compiler-fixture-matching.test.mjs ./tests/compiler-fixtures.test.mjs \
		./tests/dependency-contracts.test.mjs \
		./tests/documentation-contracts.test.mjs ./tests/generated-gate.test.mjs \
		./tests/interface-contracts.test.mjs \
		./tests/makefile-contracts.test.mjs ./tests/markdown-contracts.test.mjs \
		./tests/package-contracts.test.mjs ./tests/workflow-contracts.test.mjs

coverage: ## Measure generated JavaScript and write text plus LCOV reports
	+$(MAKE) build
	$(BUN) test --coverage --coverage-reporter=text --coverage-reporter=lcov \
		--coverage-dir=coverage ./tests/FxSequencing.test.res.mjs \
		./tests/FxEnvironment.test.res.mjs \
		./tests/IO.test.res.mjs ./tests/IoLaws.test.res.mjs \
		./tests/FxLaws.test.res.mjs ./tests/FxAgreement.test.res.mjs \
		./tests/FxEnvironmentLaws.test.res.mjs \
		./tests/consumer.test.mjs

markdownlint: ## Lint Markdown with the committed policy
	$(MDLINT) "**/*.md"

spelling: ## Regenerate and enforce the shared en-GB-oxendict spelling policy
	$(TYPOS_CONFIG_BUILDER) gate --repository .

docs-check: ## Check Markdown formatting and lint without changing documents
	$(MDTABLEFIX) --check $(MDTABLEFIX_RULES)
	+$(MAKE) markdownlint

package-check: ## Verify a clean archive and isolated JS/ReScript consumers
	+$(MAKE) clean
	+$(MAKE) check-generated
	$(BUN) scripts/package-check.mjs

audit: ## Audit the installed lockfile using the pinned Bun advisory client
	$(BUN) audit

all: ## Execute commit gates sequentially even under make -j
	+$(MAKE) check-fmt
	+$(MAKE) check-generated
	+$(MAKE) lint
	+$(MAKE) test
	+$(MAKE) docs-check
	+$(MAKE) spelling
	+$(MAKE) package-check

YAMLLINT ?= yamllint
ACTIONLINT ?= actionlint

# yamllint reads `.yamllint.yml`, which extends `.yamllint-estate.yml`, and
# resolves that path against the working directory, so it runs from the root.
yamllint: ## Lint every tracked YAML file strictly
	git ls-files --cached -- '*.yml' '*.yaml' >/dev/null
	git ls-files -z '*.yml' '*.yaml' | xargs -0 -r $(YAMLLINT) --strict --

actionlint: ## Lint the GitHub Actions workflows, including their shell scripts
	$(ACTIONLINT)
