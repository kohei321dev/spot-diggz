package main

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/kohei321dev/spot-diggz/internal/facility"
)

var testNow = time.Date(2026, time.July, 20, 0, 0, 0, 0, time.UTC)

func testFacility(id, name string) facility.Facility {
	return facility.Facility{
		ID:               id,
		Name:             name,
		Address:          "大阪府大阪市中央区1-1",
		Prefecture:       "大阪府",
		Municipality:     "大阪市中央区",
		Location:         facility.Location{Latitude: 34.67, Longitude: 135.5},
		Activities:       []string{"skateboard"},
		Hours:            []facility.OperatingHours{{Day: "daily", Opens: "09:00", Closes: "21:00"}},
		ScheduleNotes:    []string{"来場前に公式情報を確認してください。"},
		Price:            "500円",
		Reservation:      "当日受付",
		BeginnerFriendly: true,
		Features:         []string{"flat-area"},
		Rules:            []string{"ヘルメット必須"},
		Access:           facility.Access{Notes: "最寄り駅から徒歩5分"},
		EnglishTranslation: facility.FacilityEnglishTranslation{
			Name:          name,
			Address:       "1-1 Chuo-ku, Osaka",
			ScheduleNotes: []string{"Check official information before visiting."},
			Price:         "JPY 500",
			Reservation:   "Same-day registration",
			Rules:         []string{"Helmets are required."},
			AccessNotes:   "Five minutes on foot from the nearest station.",
		},
		SourceURL:         "https://example.com/facilities/" + id,
		SourceType:        "official",
		Status:            "verified",
		Confidence:        "high",
		VerifiedAt:        time.Date(2026, time.July, 15, 0, 0, 0, 0, time.UTC),
		DynamicVerifiedAt: time.Date(2026, time.July, 15, 0, 0, 0, 0, time.UTC),
		StableVerifiedAt:  time.Date(2026, time.July, 15, 0, 0, 0, 0, time.UTC),
	}
}

func writeCatalog(t *testing.T, path string, items []facility.Facility) {
	t.Helper()
	payload, err := json.Marshal(map[string]any{"facilities": items})
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, payload, 0o600); err != nil {
		t.Fatal(err)
	}
}

func writeSeed(t *testing.T, path, content string) {
	t.Helper()
	if err := os.WriteFile(path, []byte(content), 0o600); err != nil {
		t.Fatal(err)
	}
}

func readRows(t *testing.T, path string) []Row {
	t.Helper()
	content, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	rows, err := decodeRows(content)
	if err != nil {
		t.Fatal(err)
	}
	return rows
}

func TestSyncIsIdempotent(t *testing.T) {
	dir := t.TempDir()
	catalogPath := filepath.Join(dir, "catalog.json")
	outPath := filepath.Join(dir, "store.jsonl")
	writeCatalog(t, catalogPath, []facility.Facility{testFacility("OSK-T001", "Test Park A"), testFacility("OSK-T002", "Test Park B")})

	first, err := Sync(catalogPath, "", outPath, false, testNow)
	if err != nil {
		t.Fatal(err)
	}
	if !first.Wrote || first.Total != 2 || len(first.Added) != 2 {
		t.Fatalf("first report = %+v, want total=2 added=2 wrote=true", first)
	}
	before, err := os.ReadFile(outPath)
	if err != nil {
		t.Fatal(err)
	}

	second, err := Sync(catalogPath, "", outPath, false, testNow)
	if err != nil {
		t.Fatal(err)
	}
	if second.Wrote || second.Unchanged != 2 {
		t.Fatalf("second report = %+v, want unchanged=2 wrote=false", second)
	}
	after, err := os.ReadFile(outPath)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(before, after) {
		t.Fatal("second run changed the output bytes")
	}

	rows := readRows(t, outPath)
	if rows[0].FacilityID != "OSK-T001" || rows[1].FacilityID != "OSK-T002" {
		t.Fatalf("rows are not sorted by facilityId: %+v", rows)
	}
	if rows[0].ContentHash == "" || rows[0].ContentHash != hashRow(rows[0]) {
		t.Fatal("contentHash is missing or inconsistent")
	}
	if rows[0].Website != "https://example.com/facilities/OSK-T001" {
		t.Fatalf("website = %q, want catalog sourceUrl", rows[0].Website)
	}
}

func TestSyncAppliesSeed(t *testing.T) {
	dir := t.TempDir()
	catalogPath := filepath.Join(dir, "catalog.json")
	seedPath := filepath.Join(dir, "seed.json")
	outPath := filepath.Join(dir, "store.jsonl")
	writeCatalog(t, catalogPath, []facility.Facility{testFacility("OSK-T001", "Test Park A")})
	writeSeed(t, seedPath, `{"facilities": [
		{"facilityId": "OSK-T001", "name": "Test Park A", "address": "大阪府大阪市中央区1-1",
		 "prefecture": "大阪府", "municipality": "大阪市中央区", "latitude": 34.67, "longitude": 135.5,
		 "instagramProfile": "https://instagram.com/test_park.a", "sourceUrl": "https://example.com/official/a",
		 "verifiedAt": "2026-07-19T00:00:00Z"},
		{"name": "Seed Only Park", "address": "兵庫県神戸市中央区2-2",
		 "prefecture": "兵庫県", "municipality": "神戸市中央区", "latitude": 34.69, "longitude": 135.19,
		 "hoursNote": "土日 10:00-17:00（要公式確認）", "sourceUrl": "https://example.org/seed-only",
		 "verifiedAt": "2026-07-19T00:00:00Z"}
	]}`)

	report, err := Sync(catalogPath, seedPath, outPath, false, testNow)
	if err != nil {
		t.Fatal(err)
	}
	if report.Total != 2 || len(report.Added) != 2 {
		t.Fatalf("report = %+v, want total=2 added=2", report)
	}

	rows := readRows(t, outPath)
	byID := map[string]Row{rows[0].FacilityID: rows[0], rows[1].FacilityID: rows[1]}
	overlay := byID["OSK-T001"]
	if overlay.Source != sourceCatalog {
		t.Fatalf("overlay source = %q, want catalog", overlay.Source)
	}
	if overlay.InstagramProfile != "https://www.instagram.com/test_park.a/" {
		t.Fatalf("instagramProfile = %q, want normalized profile URL", overlay.InstagramProfile)
	}
	if overlay.Name != "Test Park A" || len(overlay.Hours) != 1 {
		t.Fatal("seed overlay must not change catalog facts")
	}
	var generated Row
	for _, row := range rows {
		if row.Source == sourceSeed {
			generated = row
		}
	}
	if !strings.HasPrefix(generated.FacilityID, "SEED-") {
		t.Fatalf("generated facilityId = %q, want SEED- prefix", generated.FacilityID)
	}
	if generated.HoursNote == "" || generated.Website != "https://example.org/seed-only" {
		t.Fatalf("seed row = %+v, want hoursNote and website fallback", generated)
	}

	again, err := Sync(catalogPath, seedPath, outPath, false, testNow)
	if err != nil {
		t.Fatal(err)
	}
	if again.Wrote || again.Unchanged != 2 {
		t.Fatalf("second seeded run = %+v, want unchanged=2 wrote=false", again)
	}
}

func TestSyncRejectsInvalidSeed(t *testing.T) {
	cases := map[string]string{
		"post URL":           `"instagramProfile": "https://www.instagram.com/p/a1B2c3D4e5F/"`,
		"hashtag URL":        `"instagramProfile": "https://www.instagram.com/explore/tags/skatepark/"`,
		"non-HTTPS profile":  `"instagramProfile": "http://www.instagram.com/test_park/"`,
		"wrong host":         `"instagramProfile": "https://instagram.example/test_park/"`,
		"bad prefecture":     `"prefecture": "Osaka"`,
		"future verifiedAt":  `"verifiedAt": "2026-07-21T00:00:00Z"`,
		"missing verifiedAt": `"verifiedAt": "0001-01-01T00:00:00Z"`,
	}
	for name, field := range cases {
		t.Run(name, func(t *testing.T) {
			dir := t.TempDir()
			catalogPath := filepath.Join(dir, "catalog.json")
			seedPath := filepath.Join(dir, "seed.json")
			writeCatalog(t, catalogPath, []facility.Facility{testFacility("OSK-T001", "Test Park A")})
			entry := `{"name": "Seed Park", "address": "大阪府大阪市中央区9-9", "prefecture": "大阪府", ` +
				`"municipality": "大阪市中央区", "latitude": 34.67, "longitude": 135.5, ` +
				`"sourceUrl": "https://example.org/seed", "verifiedAt": "2026-07-19T00:00:00Z", ` + field + `}`
			writeSeed(t, seedPath, `{"facilities": [`+entry+`]}`)
			if _, err := Sync(catalogPath, seedPath, filepath.Join(dir, "store.jsonl"), false, testNow); err == nil {
				t.Fatalf("Sync(%s) succeeded, want error", name)
			}
		})
	}
}

func TestSyncRejectsDuplicateSeedIDs(t *testing.T) {
	dir := t.TempDir()
	catalogPath := filepath.Join(dir, "catalog.json")
	seedPath := filepath.Join(dir, "seed.json")
	writeCatalog(t, catalogPath, []facility.Facility{testFacility("OSK-T001", "Test Park A")})
	entry := `{"facilityId": "NEW-001", "name": "Seed Park", "address": "大阪府大阪市中央区9-9", ` +
		`"prefecture": "大阪府", "municipality": "大阪市中央区", "latitude": 34.67, "longitude": 135.5, ` +
		`"sourceUrl": "https://example.org/seed", "verifiedAt": "2026-07-19T00:00:00Z"}`
	writeSeed(t, seedPath, `{"facilities": [`+entry+`, `+entry+`]}`)
	if _, err := Sync(catalogPath, seedPath, filepath.Join(dir, "store.jsonl"), false, testNow); err == nil {
		t.Fatal("Sync with duplicate seed IDs succeeded, want error")
	}
}

func TestSyncDryRunWritesNothing(t *testing.T) {
	dir := t.TempDir()
	catalogPath := filepath.Join(dir, "catalog.json")
	outPath := filepath.Join(dir, "store.jsonl")
	writeCatalog(t, catalogPath, []facility.Facility{testFacility("OSK-T001", "Test Park A")})

	report, err := Sync(catalogPath, "", outPath, true, testNow)
	if err != nil {
		t.Fatal(err)
	}
	if report.Wrote || report.Total != 1 {
		t.Fatalf("dry-run report = %+v, want total=1 wrote=false", report)
	}
	if _, err := os.Stat(outPath); !os.IsNotExist(err) {
		t.Fatal("dry-run created the output file")
	}
}

func TestRunReportsCounts(t *testing.T) {
	dir := t.TempDir()
	catalogPath := filepath.Join(dir, "catalog.json")
	outPath := filepath.Join(dir, "store.jsonl")
	writeCatalog(t, catalogPath, []facility.Facility{testFacility("OSK-T001", "Test Park A")})

	var stdout, stderr bytes.Buffer
	code := run([]string{"-catalog", catalogPath, "-out", outPath}, func() time.Time { return testNow }, &stdout, &stderr)
	if code != 0 {
		t.Fatalf("run exit = %d, stderr = %s", code, stderr.String())
	}
	if !strings.Contains(stdout.String(), "total=1 added=1") {
		t.Fatalf("stdout = %q, want counts", stdout.String())
	}
	if strings.Contains(stdout.String(), "大阪府大阪市") || strings.Contains(stdout.String(), "https://") {
		t.Fatalf("stdout leaks addresses or URLs: %q", stdout.String())
	}

	code = run([]string{"-catalog", catalogPath, "-out", ""}, func() time.Time { return testNow }, &stdout, &stderr)
	if code != 2 {
		t.Fatalf("run with empty out exit = %d, want 2", code)
	}
}
