/**
 * マーカーユーティリティのテスト
 * TDD Step 1 (Red): 失敗するテストを作成
 */
import { assertEquals, assertMatch } from "jsr:@std/assert@^1.0.0";
import {
  createEndMarker,
  createStartMarker,
  isEndMarker,
  isStartMarker,
  MARKER_END_PATTERN,
  MARKER_START_PATTERN,
  unwrapContentLine,
  wrapContentLine,
} from "./marker.ts";

Deno.test("MARKER_START_PATTERN - detects start marker", () => {
  const line = "// ─── 📄 ./desc.md (storyteller:expand) ─────────";
  assertMatch(line, MARKER_START_PATTERN);
});

Deno.test("MARKER_START_PATTERN - extracts file path", () => {
  const line = "// ─── 📄 ./desc.md (storyteller:expand) ─────────";
  const match = line.match(MARKER_START_PATTERN);
  assertEquals(match?.[1], "./desc.md");
});

Deno.test("MARKER_END_PATTERN - detects end marker", () => {
  const line = "// ─── 📄 end (storyteller:expand) ────────────────";
  assertMatch(line, MARKER_END_PATTERN);
});

Deno.test("isStartMarker - returns true for start marker", () => {
  const line = "// ─── 📄 ./path/to/file.md (storyteller:expand) ─────────";
  assertEquals(isStartMarker(line), true);
});

Deno.test("isStartMarker - returns false for non-marker", () => {
  const line = "const x = 1;";
  assertEquals(isStartMarker(line), false);
});

Deno.test("isEndMarker - returns true for end marker", () => {
  const line = "// ─── 📄 end (storyteller:expand) ────────────────";
  assertEquals(isEndMarker(line), true);
});

Deno.test("isEndMarker - returns false for non-marker", () => {
  const line = "// some comment";
  assertEquals(isEndMarker(line), false);
});

Deno.test("createStartMarker - creates valid start marker", () => {
  const marker = createStartMarker("./desc.md");
  assertMatch(marker, MARKER_START_PATTERN);
  const match = marker.match(MARKER_START_PATTERN);
  assertEquals(match?.[1], "./desc.md");
});

Deno.test("createEndMarker - creates valid end marker", () => {
  const marker = createEndMarker();
  assertMatch(marker, MARKER_END_PATTERN);
});

Deno.test("wrapContentLine - wraps content with comment prefix", () => {
  const content = "This is file content";
  const wrapped = wrapContentLine(content);
  assertEquals(wrapped, "// This is file content");
});

Deno.test("wrapContentLine - handles empty line", () => {
  const wrapped = wrapContentLine("");
  assertEquals(wrapped, "//");
});

Deno.test("unwrapContentLine - removes comment prefix", () => {
  const wrapped = "// This is file content";
  const unwrapped = unwrapContentLine(wrapped);
  assertEquals(unwrapped, "This is file content");
});

Deno.test("unwrapContentLine - handles line with only comment prefix", () => {
  const unwrapped = unwrapContentLine("//");
  assertEquals(unwrapped, "");
});

Deno.test("unwrapContentLine - handles line with space after prefix", () => {
  const unwrapped = unwrapContentLine("// content");
  assertEquals(unwrapped, "content");
});

Deno.test("wrap/unwrap round-trip preserves content", () => {
  const original = "シンデレラは心優しい娘で、";
  const wrapped = wrapContentLine(original);
  const unwrapped = unwrapContentLine(wrapped);
  assertEquals(unwrapped, original);
});
