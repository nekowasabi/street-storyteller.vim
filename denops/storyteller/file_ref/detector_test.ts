/**
 * ファイル参照検出のテスト
 * Phase 1のfile_ref_utils.tsと同様のパターンをサポート
 */
import { assertEquals, assertExists } from "jsr:@std/assert@^1.0.0";
import {
  detectFileReference,
  FILE_REF_PATTERN,
  isStorytellerFile,
  resolveFilePath,
  type FileReference,
} from "./detector.ts";

Deno.test("FILE_REF_PATTERN - detects { file: './path.md' } pattern", () => {
  const line = '  description: { file: "./desc.md" },';
  const match = line.match(FILE_REF_PATTERN);
  assertExists(match);
  assertEquals(match[1], "./desc.md");
});

Deno.test("FILE_REF_PATTERN - detects { 'file': 'path.md' } pattern", () => {
  const line = "  description: { 'file': 'path.md' },";
  const match = line.match(FILE_REF_PATTERN);
  assertExists(match);
  assertEquals(match[1], "path.md");
});

Deno.test("FILE_REF_PATTERN - detects pattern with spaces", () => {
  const line = '  { file : "./spaced.md" }';
  const match = line.match(FILE_REF_PATTERN);
  assertExists(match);
  assertEquals(match[1], "./spaced.md");
});

Deno.test("isStorytellerFile - returns true for /characters/ path", () => {
  assertEquals(isStorytellerFile("/project/characters/hero.ts"), true);
});

Deno.test("isStorytellerFile - returns true for /settings/ path", () => {
  assertEquals(isStorytellerFile("/project/settings/world.ts"), true);
});

Deno.test("isStorytellerFile - returns true for /samples/ path", () => {
  assertEquals(isStorytellerFile("/project/samples/test.ts"), true);
});

Deno.test("isStorytellerFile - returns false for other paths", () => {
  assertEquals(isStorytellerFile("/project/src/utils.ts"), false);
  assertEquals(isStorytellerFile("/project/lib/index.ts"), false);
});

Deno.test("detectFileReference - detects file reference in line", () => {
  const line = '  description: { file: "./desc.md" },';

  const result = detectFileReference(line, 10);

  assertExists(result);
  assertEquals(result.path, "./desc.md");
  assertEquals(result.lineIndex, 10);
});

Deno.test("detectFileReference - returns null for non-file-reference line", () => {
  const line = '  name: "hero",';

  const result = detectFileReference(line, 0);

  assertEquals(result, null);
});

Deno.test("detectFileReference - includes match position", () => {
  const line = '  description: { file: "./desc.md" },';

  const result = detectFileReference(line, 5);

  assertExists(result);
  assertExists(result.startChar);
  assertExists(result.endChar);
});

Deno.test("resolveFilePath - resolves relative path from current file", () => {
  const result = resolveFilePath("./desc.md", "/project/characters/hero.ts");

  assertEquals(result, "/project/characters/desc.md");
});

Deno.test("resolveFilePath - resolves parent directory path", () => {
  const result = resolveFilePath("../shared/data.md", "/project/characters/hero.ts");

  assertEquals(result, "/project/shared/data.md");
});

Deno.test("resolveFilePath - handles absolute path", () => {
  const result = resolveFilePath("/absolute/path.md", "/project/characters/hero.ts");

  assertEquals(result, "/absolute/path.md");
});

Deno.test("resolveFilePath - handles path without prefix", () => {
  const result = resolveFilePath("sibling.md", "/project/characters/hero.ts");

  assertEquals(result, "/project/characters/sibling.md");
});
