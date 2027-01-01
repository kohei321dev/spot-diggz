.PHONY: fmt test vet verify-catalog verify-docs

fmt:
	gofmt -w cmd internal

test:
	go test ./cmd/... ./internal/...

vet:
	go vet ./cmd/... ./internal/...

verify-catalog:
	go run ./cmd/catalogcheck -path data/facilities.json -minimum-validity 168h

verify-docs:
	node scripts/check-docs-links.mjs
