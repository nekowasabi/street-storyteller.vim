/**
 * インライン展開機能のテスト
 * TDD Step 1 (Red): 失敗するテストを作成
 */
import { assertEquals } from "jsr:@std/assert@^1.0.0";
import {
  collapseFileReference,
  expandFileReference,
  type ExpandResult,
} from "./expander.ts";

Deno.test("expandFileReference - expands file reference with content", () => {
  const bufferLines = [
    'const character = {',
    '  description: { file: "./desc.md" },',
    '  traits: ["優しい"],',
    '};',
  ];
  const lineIndex = 1; // description行
  const fileContent = "シンデレラは心優しい娘で、\n継母と義姉たちに虐げられながらも...";

  const result = expandFileReference(bufferLines, lineIndex, "./desc.md", fileContent);

  assertEquals(result.success, true);
  assertEquals(result.insertAfterLine, 1);
  // マーカーと内容が含まれている
  assertEquals(result.linesToInsert?.length, 4); // 開始マーカー + 2行 + 終了マーカー
  assertEquals(result.linesToInsert?.[0].includes("(storyteller:expand)"), true);
  assertEquals(result.linesToInsert?.[1], "// シンデレラは心優しい娘で、");
  assertEquals(result.linesToInsert?.[2], "// 継母と義姉たちに虐げられながらも...");
  assertEquals(result.linesToInsert?.[3].includes("end"), true);
});

Deno.test("expandFileReference - handles single line content", () => {
  const bufferLines = [
    '  description: { file: "./desc.md" },',
  ];
  const lineIndex = 0;
  const fileContent = "一行のみ";

  const result = expandFileReference(bufferLines, lineIndex, "./desc.md", fileContent);

  assertEquals(result.success, true);
  assertEquals(result.linesToInsert?.length, 3); // 開始マーカー + 1行 + 終了マーカー
});

Deno.test("expandFileReference - handles empty file content", () => {
  const bufferLines = [
    '  description: { file: "./empty.md" },',
  ];
  const lineIndex = 0;
  const fileContent = "";

  const result = expandFileReference(bufferLines, lineIndex, "./empty.md", fileContent);

  assertEquals(result.success, true);
  assertEquals(result.linesToInsert?.length, 2); // 開始マーカー + 終了マーカーのみ
});

Deno.test("collapseFileReference - collapses expanded section", () => {
  const bufferLines = [
    'const character = {',
    '  description: { file: "./desc.md" },',
    '// ─── 📄 ./desc.md (storyteller:expand) ─────────',
    '// シンデレラは心優しい娘で、',
    '// 継母と義姉たちに虐げられながらも...',
    '// ─── 📄 end (storyteller:expand) ────────────────',
    '  traits: ["優しい"],',
    '};',
  ];

  const result = collapseFileReference(bufferLines, 2); // 開始マーカー行

  assertEquals(result.success, true);
  assertEquals(result.startLine, 2);
  assertEquals(result.endLine, 5);
  assertEquals(result.linesToRemove, 4); // 開始〜終了マーカーまで
  assertEquals(result.extractedContent, "シンデレラは心優しい娘で、\n継母と義姉たちに虐げられながらも...");
  assertEquals(result.filePath, "./desc.md");
});

Deno.test("collapseFileReference - returns error for non-marker line", () => {
  const bufferLines = [
    'const character = {',
    '  description: { file: "./desc.md" },',
  ];

  const result = collapseFileReference(bufferLines, 0);

  assertEquals(result.success, false);
  assertEquals(result.error, "not_a_start_marker");
});

Deno.test("collapseFileReference - returns error when end marker not found", () => {
  const bufferLines = [
    '// ─── 📄 ./desc.md (storyteller:expand) ─────────',
    '// コンテンツ',
    '// 終了マーカーがない',
  ];

  const result = collapseFileReference(bufferLines, 0);

  assertEquals(result.success, false);
  assertEquals(result.error, "end_marker_not_found");
});

Deno.test("collapseFileReference - handles nested markers correctly", () => {
  const bufferLines = [
    '// ─── 📄 ./outer.md (storyteller:expand) ─────────',
    '// 外側のコンテンツ',
    '// ─── 📄 end (storyteller:expand) ────────────────',
    '// ─── 📄 ./inner.md (storyteller:expand) ─────────',
    '// 内側のコンテンツ',
    '// ─── 📄 end (storyteller:expand) ────────────────',
  ];

  const result = collapseFileReference(bufferLines, 0);

  assertEquals(result.success, true);
  assertEquals(result.startLine, 0);
  assertEquals(result.endLine, 2);
  assertEquals(result.extractedContent, "外側のコンテンツ");
});
