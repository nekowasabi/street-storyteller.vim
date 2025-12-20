/**
 * ファイル参照検出ユーティリティ
 *
 * Phase 1のsrc/lsp/providers/file_ref_utils.tsと同様のパターンをサポート。
 * Neovimプラグインで使用するための軽量版。
 */

import { dirname, join, resolve } from "jsr:@std/path@^1.0.0";

/**
 * ファイル参照パターン
 * { file: "./path.md" } または { 'file': 'path.md' } などを検出
 */
export const FILE_REF_PATTERN = /\{\s*['"]?file['"]?\s*:\s*['"]([^'"]+)['"]\s*\}/;

/**
 * storyteller専用ディレクトリかどうかを判定
 * (denols競合回避のため、対象ディレクトリを制限)
 */
export function isStorytellerFile(filePath: string): boolean {
  return (
    filePath.includes("/characters/") ||
    filePath.includes("/settings/") ||
    filePath.includes("/samples/")
  );
}

/**
 * ファイル参照の情報
 */
export interface FileReference {
  path: string;
  lineIndex: number;
  startChar: number;
  endChar: number;
}

/**
 * 行からファイル参照を検出
 *
 * @param line 検出対象の行
 * @param lineIndex 行のインデックス
 * @returns ファイル参照情報、見つからなければnull
 */
export function detectFileReference(
  line: string,
  lineIndex: number,
): FileReference | null {
  const match = line.match(FILE_REF_PATTERN);
  if (!match) {
    return null;
  }

  const fullMatch = match[0];
  const path = match[1];
  const startChar = line.indexOf(fullMatch);
  const endChar = startChar + fullMatch.length;

  return {
    path,
    lineIndex,
    startChar,
    endChar,
  };
}

/**
 * 相対パスを絶対パスに解決
 *
 * @param refPath ファイル参照のパス
 * @param currentFilePath 現在のファイルのパス
 * @returns 解決された絶対パス
 */
export function resolveFilePath(refPath: string, currentFilePath: string): string {
  // 絶対パスの場合はそのまま返す
  if (refPath.startsWith("/")) {
    return refPath;
  }

  // 現在のファイルのディレクトリを基準に解決
  const currentDir = dirname(currentFilePath);
  return resolve(join(currentDir, refPath));
}

/**
 * バッファ内の全ファイル参照を検出
 *
 * @param lines バッファの全行
 * @returns 検出されたファイル参照の配列
 */
export function detectAllFileReferences(lines: string[]): FileReference[] {
  const references: FileReference[] = [];

  for (let i = 0; i < lines.length; i++) {
    const ref = detectFileReference(lines[i], i);
    if (ref) {
      references.push(ref);
    }
  }

  return references;
}
