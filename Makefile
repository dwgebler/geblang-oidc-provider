# geblang-auth is expected beside this checkout, or name it: make GEBAUTH=/path/to/geblang-auth
GEBAUTH ?= ../geblang-auth
export GEBLANG_PATH := $(abspath $(GEBAUTH))

.PHONY: all check fmt test

all: check test

check:
	geblang check --strict src
	geblang check --strict tests

fmt:
	geblang fmt src/*.gb tests/*.gb

test:
	geblang test tests
	geblang test --runtime evaluator tests
