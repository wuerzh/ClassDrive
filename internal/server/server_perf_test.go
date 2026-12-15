package server

import (
	"compress/gzip"
	"io"
	"io/fs"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestGzipResponseCompressesTextWhenAccepted(t *testing.T) {
	_, app := newTestServer(t)

	compressedRequest := httptest.NewRequest(http.MethodGet, "/api/session", nil)
	compressedRequest.Header.Set("Accept-Encoding", "gzip, deflate")
	compressedRecorder := httptest.NewRecorder()
	app.ServeHTTP(compressedRecorder, compressedRequest)

	if compressedRecorder.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, body = %s", compressedRecorder.Code, compressedRecorder.Body.String())
	}
	if got := compressedRecorder.Header().Get("Content-Encoding"); got != "gzip" {
		t.Fatalf("Content-Encoding = %q, want gzip", got)
	}
	if got := compressedRecorder.Header().Get("Vary"); !strings.Contains(got, "Accept-Encoding") {
		t.Fatalf("Vary = %q, want Accept-Encoding", got)
	}
	if got := compressedRecorder.Header().Get("X-Content-Type-Options"); got != "nosniff" {
		t.Fatalf("X-Content-Type-Options = %q, want nosniff", got)
	}
	reader, err := gzip.NewReader(compressedRecorder.Body)
	if err != nil {
		t.Fatalf("new gzip reader: %v", err)
	}
	decoded, err := io.ReadAll(reader)
	if err != nil {
		t.Fatalf("read gzip body: %v", err)
	}
	_ = reader.Close()
	if !strings.Contains(string(decoded), "user") && !strings.Contains(string(decoded), "error") {
		t.Fatalf("decompressed body = %q, want JSON payload", string(decoded))
	}

	plainRequest := httptest.NewRequest(http.MethodGet, "/api/session", nil)
	plainRecorder := httptest.NewRecorder()
	app.ServeHTTP(plainRecorder, plainRequest)
	if got := plainRecorder.Header().Get("Content-Encoding"); got != "" {
		t.Fatalf("plain request Content-Encoding = %q, want empty", got)
	}
	if !strings.Contains(plainRecorder.Body.String(), "user") && !strings.Contains(plainRecorder.Body.String(), "error") {
		t.Fatalf("plain body = %q, want JSON payload", plainRecorder.Body.String())
	}
}

func TestStaticAssetsUseImmutableCacheAndIndexRevalidates(t *testing.T) {
	_, app := newTestServer(t)
	dist, err := loadFrontendDist()
	if err != nil {
		t.Fatalf("load frontend dist: %v", err)
	}
	entries, err := fs.ReadDir(dist, "assets")
	if err != nil {
		t.Fatalf("read assets dir: %v", err)
	}
	assetName := ""
	for _, entry := range entries {
		if !entry.IsDir() && strings.HasSuffix(entry.Name(), ".js") {
			assetName = entry.Name()
			break
		}
	}
	if assetName == "" {
		t.Fatalf("expected a built JS asset in embedded dist")
	}

	assetRecorder := httptest.NewRecorder()
	app.ServeHTTP(assetRecorder, httptest.NewRequest(http.MethodGet, "/assets/"+assetName, nil))
	if assetRecorder.Code != http.StatusOK {
		t.Fatalf("asset status = %d", assetRecorder.Code)
	}
	if got := assetRecorder.Header().Get("Cache-Control"); got != "public, max-age=31536000, immutable" {
		t.Fatalf("asset Cache-Control = %q", got)
	}

	indexRecorder := httptest.NewRecorder()
	app.ServeHTTP(indexRecorder, httptest.NewRequest(http.MethodGet, "/", nil))
	if indexRecorder.Code != http.StatusOK {
		t.Fatalf("index status = %d", indexRecorder.Code)
	}
	if got := indexRecorder.Header().Get("Cache-Control"); got != "no-cache" {
		t.Fatalf("index Cache-Control = %q, want no-cache", got)
	}
	etag := indexRecorder.Header().Get("ETag")
	if etag == "" {
		t.Fatalf("expected ETag on index.html response")
	}

	revalidateRequest := httptest.NewRequest(http.MethodGet, "/login", nil)
	revalidateRequest.Header.Set("If-None-Match", etag)
	revalidateRecorder := httptest.NewRecorder()
	app.ServeHTTP(revalidateRecorder, revalidateRequest)
	if revalidateRecorder.Code != http.StatusNotModified {
		t.Fatalf("revalidate status = %d, want %d", revalidateRecorder.Code, http.StatusNotModified)
	}

	gzipRequest := httptest.NewRequest(http.MethodGet, "/", nil)
	gzipRequest.Header.Set("Accept-Encoding", "gzip")
	gzipRecorder := httptest.NewRecorder()
	app.ServeHTTP(gzipRecorder, gzipRequest)
	if gzipRecorder.Header().Get("Content-Encoding") != "gzip" {
		t.Fatalf("index Content-Encoding = %q, want gzip", gzipRecorder.Header().Get("Content-Encoding"))
	}
	reader, err := gzip.NewReader(gzipRecorder.Body)
	if err != nil {
		t.Fatalf("new gzip reader: %v", err)
	}
	decoded, err := io.ReadAll(reader)
	_ = reader.Close()
	if err != nil {
		t.Fatalf("read index gzip body: %v", err)
	}
	if !strings.Contains(string(decoded), "<div id=\"app\">") {
		t.Fatalf("decompressed index missing app root")
	}

	missingRecorder := httptest.NewRecorder()
	app.ServeHTTP(missingRecorder, httptest.NewRequest(http.MethodGet, "/not-a-real-file.xyz", nil))
	if missingRecorder.Code != http.StatusNotFound {
		t.Fatalf("missing static asset status = %d, want 404", missingRecorder.Code)
	}
}

func TestHotFileQueriesUseIndexes(t *testing.T) {
	_, app := newTestServer(t)

	plans := map[string]struct {
		query string
		index string
	}{
		"list entries": {
			query: `explain query plan select id, space, class_id, parent_path, item_path, name, kind, mime_type, size, disk_path, created_at, updated_at from file_entries where space = ? and ifnull(class_id, 0) = ? and parent_path = ? order by kind desc, name asc`,
			index: "idx_file_entries_parent",
		},
		"search entries": {
			query: `explain query plan select id from file_entries where space = ? and ifnull(class_id, 0) = ? and item_path >= ? and item_path < ? order by kind desc, item_path asc`,
			index: "idx_file_entries_scope_path",
		},
		"descendant range": {
			query: `explain query plan select count(*) from file_entries where space = ? and ifnull(class_id, 0) = ? and item_path >= ? and item_path < ?`,
			index: "idx_file_entries_scope_path",
		},
	}

	for name, item := range plans {
		argCount := strings.Count(item.query, "?")
		args := make([]any, argCount)
		for index := range args {
			args[index] = int64(0)
		}
		rows, err := app.db.Query(item.query, args...)
		if err != nil {
			t.Fatalf("%s: %v", name, err)
		}
		var details []string
		for rows.Next() {
			var id, parent, unused int
			var detail string
			if err := rows.Scan(&id, &parent, &unused, &detail); err != nil {
				_ = rows.Close()
				t.Fatalf("%s scan: %v", name, err)
			}
			details = append(details, detail)
		}
		if err := rows.Err(); err != nil {
			_ = rows.Close()
			t.Fatalf("%s rows: %v", name, err)
		}
		_ = rows.Close()
		plan := strings.Join(details, " | ")
		if !strings.Contains(plan, item.index) {
			t.Fatalf("%s plan = %q, want index %s", name, plan, item.index)
		}
	}
}

func TestTeacherSessionCacheRefreshesAfterProfileUpdateAndLogout(t *testing.T) {
	_, app := newTestServer(t)
	teacher, err := app.findTeacherByID(1)
	if err != nil || teacher == nil {
		t.Fatalf("find seeded teacher: %v", err)
	}
	if err := app.createSession("cache-test-token", teacher.ID); err != nil {
		t.Fatalf("create session: %v", err)
	}
	cached, err := app.findTeacherBySession("cache-test-token")
	if err != nil || cached.DisplayName != teacher.DisplayName {
		t.Fatalf("initial session lookup = %#v, err = %v", cached, err)
	}

	newName := "缓存刷新老师"
	if _, _, err := app.updateTeacherProfile(*teacher, updateTeacherProfileRequest{DisplayName: &newName}); err != nil {
		t.Fatalf("update profile: %v", err)
	}
	refreshed, err := app.findTeacherBySession("cache-test-token")
	if err != nil {
		t.Fatalf("session lookup after update: %v", err)
	}
	if refreshed.DisplayName != newName {
		t.Fatalf("cached display name = %q, want %q", refreshed.DisplayName, newName)
	}

	if err := app.deleteSession("cache-test-token"); err != nil {
		t.Fatalf("delete session: %v", err)
	}
	if _, err := app.findTeacherBySession("cache-test-token"); err == nil {
		t.Fatalf("expected deleted session lookup to fail")
	}
}
