/**
 * ファイル参照のインライン展開・折りたたみ機能
 *
 * バッファ内のファイル参照を検出し、マーカー付きでコンテンツを展開したり、
 * 展開されたセクションを折りたたんだりする機能を提供します。
 */

import {
  createEndMarker,
  createStartMarker,
  extractFilePath,
  isEndMarker,
  isStartMarker,
  unwrapContentLine,
  wrapContentLine,
} from "./marker.ts";

/**
 * 展開結果の型
 */
export interface ExpandResult {
  success: boolean;
  insertAfterLine?: number;
  linesToInsert?: string[];
  error?: string;
}

/**
 * 折りたたみ結果の型
 */
export interface CollapseResult {
  success: boolean;
  startLine?: number;
  endLine?: number;
  linesToRemove?: number;
  extractedContent?: string;
  filePath?: string;
  error?: "not_a_start_marker" | "end_marker_not_found";
}

/**
 * ファイル参照をインライン展開用の行配列に変換
 *
 * @param bufferLines バッファの全行
 * @param lineIndex ファイル参照がある行のインデックス
 * @param filePath ファイルパス（マーカーに表示）
 * @param fileContent ファイルの内容
 * @returns 展開結果
 */
export function expandFileReference(
  _bufferLines: string[],
  lineIndex: number,
  filePath: string,
  fileContent: string,
): ExpandResult {
  const linesToInsert: string[] = [];

  // 開始マーカー
  linesToInsert.push(createStartMarker(filePath));

  // ファイル内容をラップして追加（空でない場合）
  if (fileContent.length > 0) {
    const contentLines = fileContent.split("\n");
    for (const line of contentLines) {
      linesToInsert.push(wrapContentLine(line));
    }
  }

  // 終了マーカー
  linesToInsert.push(createEndMarker());

  return {
    success: true,
    insertAfterLine: lineIndex,
    linesToInsert,
  };
}

/**
 * 展開されたセクションを折りたたみ、コンテンツを抽出
 *
 * @param bufferLines バッファの全行
 * @param startLineIndex 開始マーカーがある行のインデックス
 * @returns 折りたたみ結果（抽出されたコンテンツを含む）
 */
export function collapseFileReference(
  bufferLines: string[],
  startLineIndex: number,
): CollapseResult {
  const startLine = bufferLines[startLineIndex];

  // 開始マーカーかチェック
  if (!isStartMarker(startLine)) {
    return {
      success: false,
      error: "not_a_start_marker",
    };
  }

  // ファイルパスを抽出
  const filePath = extractFilePath(startLine);

  // 終了マーカーを探す
  let endLineIndex = -1;
  for (let i = startLineIndex + 1; i < bufferLines.length; i++) {
    if (isEndMarker(bufferLines[i])) {
      endLineIndex = i;
      break;
    }
  }

  if (endLineIndex === -1) {
    return {
      success: false,
      error: "end_marker_not_found",
    };
  }

  // コンテンツを抽出（開始マーカーと終了マーカーの間）
  const contentLines: string[] = [];
  for (let i = startLineIndex + 1; i < endLineIndex; i++) {
    contentLines.push(unwrapContentLine(bufferLines[i]));
  }

  const extractedContent = contentLines.join("\n");
  const linesToRemove = endLineIndex - startLineIndex + 1;

  return {
    success: true,
    startLine: startLineIndex,
    endLine: endLineIndex,
    linesToRemove,
    extractedContent,
    filePath: filePath || undefined,
  };
}
