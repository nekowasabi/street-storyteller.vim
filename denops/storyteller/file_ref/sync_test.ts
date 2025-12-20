/**
 * 保存時同期機能のテスト
 * TDD Step 1 (Red): 失敗するテストを作成
 */
import { assertEquals, assertExists } from "jsr:@std/assert@^1.0.0";
import {
  detectExpandedSections,
  type ExpandedSection,
  syncOnSave,
  type SyncResult,
} from "./sync.ts";

Deno.test("detectExpandedSections - detects single expanded section", () => {
  const bufferLines = [
    'const character = {',
    '  description: { file: "./desc.md" },',
    '// ─── 📄 ./desc.md (storyteller:expand) ─────────',
    '// シンデレラは心優しい娘',
    '// ─── 📄 end (storyteller:expand) ────────────────',
    '  traits: ["優しい"],',
    '};',
  ];

  const sections = detectExpandedSections(bufferLines);

  assertEquals(sections.length, 1);
  assertEquals(sections[0].filePath, "./desc.md");
  assertEquals(sections[0].startLine, 2);
  assertEquals(sections[0].endLine, 4);
  assertEquals(sections[0].content, "シンデレラは心優しい娘");
});

Deno.test("detectExpandedSections - detects multiple expanded sections", () => {
  const bufferLines = [
    '// ─── 📄 ./file1.md (storyteller:expand) ─────────',
    '// 内容1',
    '// ─── 📄 end (storyteller:expand) ────────────────',
    'some code',
    '// ─── 📄 ./file2.md (storyteller:expand) ─────────',
    '// 内容2',
    '// 内容2続き',
    '// ─── 📄 end (storyteller:expand) ────────────────',
  ];

  const sections = detectExpandedSections(bufferLines);

  assertEquals(sections.length, 2);
  assertEquals(sections[0].filePath, "./file1.md");
  assertEquals(sections[0].content, "内容1");
  assertEquals(sections[1].filePath, "./file2.md");
  assertEquals(sections[1].content, "内容2\n内容2続き");
});

Deno.test("detectExpandedSections - returns empty array when no sections", () => {
  const bufferLines = [
    'const x = 1;',
    'const y = 2;',
  ];

  const sections = detectExpandedSections(bufferLines);

  assertEquals(sections.length, 0);
});

Deno.test("detectExpandedSections - handles unclosed section gracefully", () => {
  const bufferLines = [
    '// ─── 📄 ./incomplete.md (storyteller:expand) ─────────',
    '// 終了マーカーがない',
  ];

  const sections = detectExpandedSections(bufferLines);

  assertEquals(sections.length, 0); // 不完全なセクションはスキップ
});

Deno.test("syncOnSave - returns sync results for each section", async () => {
  const bufferLines = [
    '// ─── 📄 ./test1.md (storyteller:expand) ─────────',
    '// テスト内容',
    '// ─── 📄 end (storyteller:expand) ────────────────',
  ];

  const mockWriteFile = async (path: string, content: string): Promise<void> => {
    assertEquals(path, "./test1.md");
    assertEquals(content, "テスト内容");
  };

  const results = await syncOnSave(bufferLines, "/base/dir", mockWriteFile);

  assertEquals(results.length, 1);
  assertEquals(results[0].success, true);
  assertEquals(results[0].filePath, "./test1.md");
  assertEquals(results[0].linesRemoved, 3);
});

Deno.test("syncOnSave - processes sections in reverse order", async () => {
  const bufferLines = [
    '// ─── 📄 ./first.md (storyteller:expand) ─────────',
    '// 最初',
    '// ─── 📄 end (storyteller:expand) ────────────────',
    'code',
    '// ─── 📄 ./second.md (storyteller:expand) ─────────',
    '// 二番目',
    '// ─── 📄 end (storyteller:expand) ────────────────',
  ];

  const writtenOrder: string[] = [];
  const mockWriteFile = async (path: string, _content: string): Promise<void> => {
    writtenOrder.push(path);
  };

  await syncOnSave(bufferLines, "/base/dir", mockWriteFile);

  // 逆順で処理される（後ろから削除しないとインデックスがずれる）
  assertEquals(writtenOrder, ["./second.md", "./first.md"]);
});

Deno.test("syncOnSave - handles write errors gracefully", async () => {
  const bufferLines = [
    '// ─── 📄 ./error.md (storyteller:expand) ─────────',
    '// 内容',
    '// ─── 📄 end (storyteller:expand) ────────────────',
  ];

  const mockWriteFile = async (_path: string, _content: string): Promise<void> => {
    throw new Error("Write failed");
  };

  const results = await syncOnSave(bufferLines, "/base/dir", mockWriteFile);

  assertEquals(results.length, 1);
  assertEquals(results[0].success, false);
  assertEquals(results[0].error, "Write failed");
});

Deno.test("syncOnSave - resolves relative paths correctly", async () => {
  const bufferLines = [
    '// ─── 📄 ../shared/data.md (storyteller:expand) ─────────',
    '// 共有データ',
    '// ─── 📄 end (storyteller:expand) ────────────────',
  ];

  let writtenPath = "";
  const mockWriteFile = async (path: string, _content: string): Promise<void> => {
    writtenPath = path;
  };

  await syncOnSave(bufferLines, "/project/src", mockWriteFile);

  // パスは相対パスのまま渡される（ベースディレクトリとの結合はwriteFile側で行う）
  assertEquals(writtenPath, "../shared/data.md");
});
