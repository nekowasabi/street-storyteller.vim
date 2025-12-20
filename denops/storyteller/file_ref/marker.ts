/**
 * ファイル参照展開用マーカーユーティリティ
 *
 * インライン展開時に使用するマーカー（開始・終了）と、
 * コンテンツ行のラップ/アンラップ機能を提供します。
 */

/**
 * 開始マーカーを検出する正規表現
 * 例: // ─── 📄 ./desc.md (storyteller:expand) ─────────
 */
export const MARKER_START_PATTERN =
  /^\/\/\s*─+\s*📄\s*(.+?)\s*\(storyteller:expand\)\s*─+$/;

/**
 * 終了マーカーを検出する正規表現
 * 例: // ─── 📄 end (storyteller:expand) ────────────────
 */
export const MARKER_END_PATTERN =
  /^\/\/\s*─+\s*📄\s*end\s*\(storyteller:expand\)\s*─+$/;

/**
 * 行が開始マーカーかどうかを判定
 */
export function isStartMarker(line: string): boolean {
  return MARKER_START_PATTERN.test(line);
}

/**
 * 行が終了マーカーかどうかを判定
 */
export function isEndMarker(line: string): boolean {
  return MARKER_END_PATTERN.test(line);
}

/**
 * 開始マーカーからファイルパスを抽出
 */
export function extractFilePath(line: string): string | null {
  const match = line.match(MARKER_START_PATTERN);
  return match ? match[1] : null;
}

/**
 * 開始マーカーを生成
 * @param filePath ファイルパス（相対パス推奨）
 */
export function createStartMarker(filePath: string): string {
  return `// ─── 📄 ${filePath} (storyteller:expand) ─────────`;
}

/**
 * 終了マーカーを生成
 */
export function createEndMarker(): string {
  return "// ─── 📄 end (storyteller:expand) ────────────────";
}

/**
 * コンテンツ行をコメント形式でラップ
 * @param content 元のコンテンツ行
 */
export function wrapContentLine(content: string): string {
  if (content === "") {
    return "//";
  }
  return `// ${content}`;
}

/**
 * ラップされた行からコンテンツを抽出
 * @param line コメント形式の行
 */
export function unwrapContentLine(line: string): string {
  // "// " (スペースあり) または "//" (スペースなし) を除去
  if (line.startsWith("// ")) {
    return line.slice(3);
  }
  if (line === "//") {
    return "";
  }
  if (line.startsWith("//")) {
    return line.slice(2);
  }
  return line;
}
