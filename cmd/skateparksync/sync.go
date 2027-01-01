// Command skateparksync is an experimental batch that snapshots verified
// skatepark information into a local JSON Lines store. It only merges the
// Git-managed facility catalog with a curator-maintained seed file; it never
// scrapes websites or social media. Re-running it with unchanged inputs
// leaves the output byte-identical.
package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/url"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"strings"
	"time"

	"github.com/kohei321dev/spot-diggz/internal/facility"
)

const (
	sourceCatalog = "catalog"
	sourceSeed    = "seed"

	maxStoreBytes = 32 * 1024 * 1024
)

// Row is one local skatepark record. It intentionally has no hashtag field:
// post, hashtag, and feed collection is out of scope for this project.
type Row struct {
	FacilityID       string                    `json:"facilityId"`
	Source           string                    `json:"source"`
	Name             string                    `json:"name"`
	Address          string                    `json:"address"`
	Prefecture       string                    `json:"prefecture"`
	Municipality     string                    `json:"municipality"`
	Latitude         float64                   `json:"latitude"`
	Longitude        float64                   `json:"longitude"`
	Hours            []facility.OperatingHours `json:"hours,omitempty"`
	HoursStatus      facility.HoursStatus      `json:"hoursStatus,omitempty"`
	HoursNote        string                    `json:"hoursNote,omitempty"`
	Website          string                    `json:"website,omitempty"`
	InstagramProfile string                    `json:"instagramProfile,omitempty"`
	SourceURL        string                    `json:"sourceUrl"`
	VerifiedAt       time.Time                 `json:"verifiedAt"`
	ContentHash      string                    `json:"contentHash"`
}

// SeedEntry is one curator-maintained record. Entries with a facilityId that
// matches the catalog override only the curated web fields; all other entries
// are appended as new rows.
type SeedEntry struct {
	FacilityID       string    `json:"facilityId,omitempty"`
	Name             string    `json:"name"`
	Address          string    `json:"address"`
	Prefecture       string    `json:"prefecture"`
	Municipality     string    `json:"municipality"`
	Latitude         float64   `json:"latitude"`
	Longitude        float64   `json:"longitude"`
	HoursNote        string    `json:"hoursNote,omitempty"`
	Website          string    `json:"website,omitempty"`
	InstagramProfile string    `json:"instagramProfile,omitempty"`
	SourceURL        string    `json:"sourceUrl"`
	VerifiedAt       time.Time `json:"verifiedAt"`
}

type seedFile struct {
	Facilities []SeedEntry `json:"facilities"`
}

// Report summarizes one sync run. It carries facility IDs only, never
// addresses, URLs, or handles.
type Report struct {
	Total     int
	Added     []string
	Updated   []string
	Unchanged int
	Wrote     bool
	OutPath   string
}

// Sync merges the catalog with the optional seed file and writes the local
// store. It is idempotent: unchanged inputs produce byte-identical output and
// skip the write.
func Sync(catalogPath, seedPath, outPath string, dryRun bool, now time.Time) (Report, error) {
	if strings.TrimSpace(catalogPath) == "" {
		return Report{}, fmt.Errorf("catalog path must not be empty")
	}
	if strings.TrimSpace(outPath) == "" {
		return Report{}, fmt.Errorf("output path must not be empty")
	}
	if now.IsZero() {
		return Report{}, fmt.Errorf("reference time must not be zero")
	}

	catalog, err := facility.LoadCatalogFile(catalogPath)
	if err != nil {
		return Report{}, fmt.Errorf("load catalog: %w", err)
	}
	rows := make(map[string]Row, 64)
	for _, item := range catalog.List("") {
		rows[item.ID] = rowFromCatalog(item)
	}

	if strings.TrimSpace(seedPath) != "" {
		entries, err := loadSeedFile(seedPath, now)
		if err != nil {
			return Report{}, err
		}
		if err := applySeed(rows, entries); err != nil {
			return Report{}, err
		}
	}

	ordered := make([]Row, 0, len(rows))
	for _, row := range rows {
		row.ContentHash = hashRow(row)
		ordered = append(ordered, row)
	}
	sort.Slice(ordered, func(i, j int) bool { return ordered[i].FacilityID < ordered[j].FacilityID })

	content, err := encodeRows(ordered)
	if err != nil {
		return Report{}, err
	}
	if len(content) > maxStoreBytes {
		return Report{}, fmt.Errorf("output exceeds the %d-byte capacity", maxStoreBytes)
	}

	report := Report{Total: len(ordered), OutPath: outPath}
	previous, err := readExisting(outPath)
	if err != nil {
		return Report{}, err
	}
	if previous != nil {
		previousRows, err := decodeRows(previous)
		if err != nil {
			return Report{}, fmt.Errorf("decode existing store: %w", err)
		}
		previousByID := make(map[string]Row, len(previousRows))
		for _, row := range previousRows {
			previousByID[row.FacilityID] = row
		}
		for _, row := range ordered {
			old, exists := previousByID[row.FacilityID]
			switch {
			case !exists:
				report.Added = append(report.Added, row.FacilityID)
			case old.ContentHash != row.ContentHash:
				report.Updated = append(report.Updated, row.FacilityID)
			default:
				report.Unchanged++
			}
		}
		if bytes.Equal(previous, content) {
			report.Wrote = false
			return report, nil
		}
	} else {
		for _, row := range ordered {
			report.Added = append(report.Added, row.FacilityID)
		}
	}
	sort.Strings(report.Added)
	sort.Strings(report.Updated)

	if dryRun {
		report.Wrote = false
		return report, nil
	}
	if err := writeAtomic(outPath, content); err != nil {
		return Report{}, err
	}
	report.Wrote = true
	return report, nil
}

func rowFromCatalog(item facility.Facility) Row {
	row := Row{
		FacilityID:   item.ID,
		Source:       sourceCatalog,
		Name:         item.Name,
		Address:      item.Address,
		Prefecture:   item.Prefecture,
		Municipality: item.Municipality,
		Latitude:     item.Location.Latitude,
		Longitude:    item.Location.Longitude,
		Hours:        item.Hours,
		HoursStatus:  item.HoursStatus,
		Website:      item.SourceURL,
		SourceURL:    item.SourceURL,
		VerifiedAt:   item.VerifiedAt,
	}
	for _, link := range item.SocialLinks {
		if link.Platform == facility.SocialPlatformInstagram {
			row.InstagramProfile = link.URL
		}
	}
	return row
}

func loadSeedFile(path string, now time.Time) ([]SeedEntry, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, fmt.Errorf("open seed file %q: %w", path, err)
	}
	defer file.Close()

	var data seedFile
	decoder := json.NewDecoder(file)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&data); err != nil {
		return nil, fmt.Errorf("decode seed file: %w", err)
	}
	var trailing any
	if err := decoder.Decode(&trailing); err != io.EOF {
		if err == nil {
			return nil, fmt.Errorf("invalid seed file: multiple JSON values")
		}
		return nil, fmt.Errorf("decode trailing seed file data: %w", err)
	}

	seen := make(map[string]int, len(data.Facilities))
	for index := range data.Facilities {
		entry := &data.Facilities[index]
		if err := validateSeedEntry(entry, now); err != nil {
			return nil, fmt.Errorf("invalid seed entry %d: %w", index, err)
		}
		if entry.FacilityID != "" {
			if _, exists := seen[entry.FacilityID]; exists {
				return nil, fmt.Errorf("invalid seed entry %d: duplicate facilityId", index)
			}
			seen[entry.FacilityID] = index
		}
	}
	return data.Facilities, nil
}

func validateSeedEntry(entry *SeedEntry, now time.Time) error {
	if strings.TrimSpace(entry.Name) == "" || strings.TrimSpace(entry.Address) == "" {
		return fmt.Errorf("name and address are required")
	}
	if strings.TrimSpace(entry.Prefecture) == "" || strings.TrimSpace(entry.Municipality) == "" {
		return fmt.Errorf("prefecture and municipality are required")
	}
	if !slices.Contains(strings.Fields(facility.JapanesePrefectures), entry.Prefecture) {
		return fmt.Errorf("prefecture must be a canonical Japanese prefecture")
	}
	if entry.Latitude < -90 || entry.Latitude > 90 || entry.Longitude < -180 || entry.Longitude > 180 {
		return fmt.Errorf("location is out of range")
	}
	if !isAbsoluteHTTPURL(entry.SourceURL) {
		return fmt.Errorf("sourceUrl must be an absolute HTTP(S) URL")
	}
	if entry.Website != "" && !isAbsoluteHTTPURL(entry.Website) {
		return fmt.Errorf("website must be an absolute HTTP(S) URL")
	}
	if entry.InstagramProfile != "" {
		normalized, ok := normalizeInstagramProfile(entry.InstagramProfile)
		if !ok {
			return fmt.Errorf("instagramProfile must be an Instagram profile URL")
		}
		entry.InstagramProfile = normalized
	}
	if entry.VerifiedAt.IsZero() {
		return fmt.Errorf("verifiedAt is required")
	}
	if entry.VerifiedAt.After(now) {
		return fmt.Errorf("verifiedAt must not be in the future")
	}
	return nil
}

func applySeed(rows map[string]Row, entries []SeedEntry) error {
	for _, entry := range entries {
		if entry.FacilityID != "" {
			if existing, ok := rows[entry.FacilityID]; ok {
				rows[entry.FacilityID] = overlaySeed(existing, entry)
				continue
			}
			rows[entry.FacilityID] = rowFromSeed(entry.FacilityID, entry)
			continue
		}
		generated := generatedSeedID(entry)
		if _, exists := rows[generated]; exists {
			return fmt.Errorf("seed entry for %q collides with an existing row", entry.Name)
		}
		rows[generated] = rowFromSeed(generated, entry)
	}
	return nil
}

func overlaySeed(existing Row, entry SeedEntry) Row {
	if entry.Website != "" {
		existing.Website = entry.Website
	}
	if entry.InstagramProfile != "" {
		existing.InstagramProfile = entry.InstagramProfile
	}
	if entry.SourceURL != "" {
		existing.SourceURL = entry.SourceURL
	}
	if !entry.VerifiedAt.IsZero() {
		existing.VerifiedAt = entry.VerifiedAt
	}
	return existing
}

func rowFromSeed(id string, entry SeedEntry) Row {
	website := entry.Website
	if website == "" {
		website = entry.SourceURL
	}
	return Row{
		FacilityID:       id,
		Source:           sourceSeed,
		Name:             entry.Name,
		Address:          entry.Address,
		Prefecture:       entry.Prefecture,
		Municipality:     entry.Municipality,
		Latitude:         entry.Latitude,
		Longitude:        entry.Longitude,
		HoursNote:        entry.HoursNote,
		Website:          website,
		InstagramProfile: entry.InstagramProfile,
		SourceURL:        entry.SourceURL,
		VerifiedAt:       entry.VerifiedAt,
	}
}

func generatedSeedID(entry SeedEntry) string {
	sum := sha256.Sum256([]byte(strings.ToLower(strings.TrimSpace(entry.Name)) + "|" + strings.ToLower(strings.TrimSpace(entry.Address))))
	return "SEED-" + strings.ToUpper(hex.EncodeToString(sum[:])[:12])
}

func hashRow(row Row) string {
	row.ContentHash = ""
	payload, err := json.Marshal(row)
	if err != nil {
		return ""
	}
	sum := sha256.Sum256(payload)
	return hex.EncodeToString(sum[:])
}

func encodeRows(rows []Row) ([]byte, error) {
	var buffer bytes.Buffer
	encoder := json.NewEncoder(&buffer)
	encoder.SetEscapeHTML(false)
	for _, row := range rows {
		if err := encoder.Encode(row); err != nil {
			return nil, fmt.Errorf("encode skatepark row: %w", err)
		}
	}
	return buffer.Bytes(), nil
}

func decodeRows(content []byte) ([]Row, error) {
	rows := make([]Row, 0)
	decoder := json.NewDecoder(bytes.NewReader(content))
	for {
		var row Row
		if err := decoder.Decode(&row); err != nil {
			if err == io.EOF {
				return rows, nil
			}
			return nil, err
		}
		rows = append(rows, row)
	}
}

func readExisting(path string) ([]byte, error) {
	content, err := os.ReadFile(filepath.Clean(path))
	if err != nil {
		if os.IsNotExist(err) {
			return nil, nil
		}
		return nil, fmt.Errorf("read existing store: %w", err)
	}
	return content, nil
}

func writeAtomic(path string, content []byte) error {
	clean := filepath.Clean(path)
	if err := os.MkdirAll(filepath.Dir(clean), 0o700); err != nil {
		return fmt.Errorf("create store directory: %w", err)
	}
	temporaryPath := clean + ".tmp"
	temporary, err := os.OpenFile(temporaryPath, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, 0o600)
	if err != nil {
		return fmt.Errorf("create store temporary file: %w", err)
	}
	if err := temporary.Chmod(0o600); err != nil {
		temporary.Close()
		return fmt.Errorf("restrict store temporary file permissions: %w", err)
	}
	if _, err := temporary.Write(content); err != nil {
		temporary.Close()
		return fmt.Errorf("write store temporary file: %w", err)
	}
	if err := temporary.Sync(); err != nil {
		temporary.Close()
		return fmt.Errorf("sync store temporary file: %w", err)
	}
	if err := temporary.Close(); err != nil {
		return fmt.Errorf("close store temporary file: %w", err)
	}
	if err := os.Rename(temporaryPath, clean); err != nil {
		return fmt.Errorf("replace store: %w", err)
	}
	return nil
}

func isAbsoluteHTTPURL(value string) bool {
	parsed, err := url.ParseRequestURI(value)
	if err != nil {
		return false
	}
	return (parsed.Scheme == "https" || parsed.Scheme == "http") && parsed.Host != ""
}

// normalizeInstagramProfile accepts profile URLs only. Post, explore, hashtag,
// and other multi-segment paths are rejected.
func normalizeInstagramProfile(value string) (string, bool) {
	parsed, err := url.ParseRequestURI(value)
	if err != nil || parsed.Scheme != "https" || parsed.User != nil || parsed.Port() != "" ||
		strings.HasSuffix(parsed.Host, ":") || parsed.RawQuery != "" || parsed.Fragment != "" {
		return "", false
	}
	hostname := parsed.Hostname()
	if hostname != "instagram.com" && hostname != "www.instagram.com" {
		return "", false
	}
	handle := strings.Trim(parsed.Path, "/")
	if handle == "" || handle == "." || handle == ".." || strings.Contains(handle, "/") {
		return "", false
	}
	for _, character := range handle {
		if (character < 'a' || character > 'z') &&
			(character < 'A' || character > 'Z') &&
			(character < '0' || character > '9') &&
			character != '_' && character != '.' {
			return "", false
		}
	}
	return "https://www.instagram.com/" + handle + "/", true
}
