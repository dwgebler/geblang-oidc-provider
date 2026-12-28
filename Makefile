# geblang-auth is expected beside this checkout, or name it: make GEBAUTH=/path/to/geblang-auth
GEBAUTH ?= ../geblang-auth
export GEBLANG_PATH := $(abspath $(GEBAUTH)):$(CURDIR)/examples

.PHONY: all check fmt test e2e

all: check test

check:
	geblang check --strict src
	geblang check --strict tests
	GEBLANG_PATH=$(GEBLANG_PATH):$(CURDIR) geblang check --strict examples

fmt:
	geblang fmt src/*.gb tests/*.gb examples/*.gb

test:
	geblang test tests
	geblang test --runtime evaluator tests

# Drives both examples in Chromium. Needs Node and Playwright.
e2e: export GEBLANG_PATH := $(GEBLANG_PATH):$(CURDIR)
e2e:
	mkdir -p build; cd build; \
	geblang ../examples/provider.gb & provider=$$!; sleep 4; \
	geblang ../examples/client.gb & client=$$!; sleep 3; \
	node ../tests/e2e/examples.mjs; code=$$?; kill $$provider $$client; exit $$code
