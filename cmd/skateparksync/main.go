package main

import (
	"flag"
	"fmt"
	"io"
	"os"
	"strings"
	"time"
)

const (
	defaultCatalogPath = "data/facilities.json"
	defaultOutPath     = "var/skateparks.jsonl"
)

func main() {
	os.Exit(run(os.Args[1:], time.Now, os.Stdout, os.Stderr))
}

func run(args []string, now func() time.Time, stdout, stderr io.Writer) int {
	flags := flag.NewFlagSet("skateparksync", flag.ContinueOnError)
	flags.SetOutput(stderr)
	catalogPath := flags.String("catalog", defaultCatalogPath, "path to the facility catalog")
	seedPath := flags.String("seed", "", "path to an optional curator-maintained seed file")
	outPath := flags.String("out", defaultOutPath, "path to the local JSON Lines store")
	dryRun := flags.Bool("dry-run", false, "compute the sync report without writing the store")
	if err := flags.Parse(args); err != nil {
		return 2
	}
	if flags.NArg() != 0 {
		fmt.Fprintln(stderr, "skateparksync: positional arguments are not supported")
		return 2
	}
	if strings.TrimSpace(*catalogPath) == "" {
		fmt.Fprintln(stderr, "skateparksync: catalog must not be empty")
		return 2
	}
	if strings.TrimSpace(*outPath) == "" {
		fmt.Fprintln(stderr, "skateparksync: out must not be empty")
		return 2
	}

	referenceTime := now()
	if referenceTime.IsZero() {
		fmt.Fprintln(stderr, "skateparksync: current time must not be zero")
		return 1
	}
	report, err := Sync(*catalogPath, *seedPath, *outPath, *dryRun, referenceTime)
	if err != nil {
		fmt.Fprintf(stderr, "skateparksync: %v\n", err)
		return 1
	}

	fmt.Fprintf(stdout, "skateparksync: total=%d added=%d updated=%d unchanged=%d wrote=%t out=%s\n",
		report.Total, len(report.Added), len(report.Updated), report.Unchanged, report.Wrote, report.OutPath)
	if len(report.Added) > 0 {
		fmt.Fprintf(stdout, "skateparksync: added %s\n", strings.Join(report.Added, ", "))
	}
	if len(report.Updated) > 0 {
		fmt.Fprintf(stdout, "skateparksync: updated %s\n", strings.Join(report.Updated, ", "))
	}
	return 0
}
