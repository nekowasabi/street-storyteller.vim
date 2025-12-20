/**
 * 保存時同期機能
 *
 * バッファ内の展開されたセクションを検出し、
 * 保存時に参照先ファイルへ内容を書き込み、
 * マーカー行をバッファから削除する機能を提供します。
 */

import {
  extractFilePath,
  isEndMarker,
  isStartMarker,
  unwrapContentLine,
} from "./marker.ts";

/**
 * 展開されたセクションの情報
 */
export interface ExpandedSection {
  filePath: string;
  startLine: number;
  endLine: number;
  content: string;
}

/**
 * 同期結果
 */
export interface SyncResult {
  success: boolean;
  filePath: string;
  linesRemoved: number;
  startLine: number;
  endLine: number;
  error?: string;
}

/**
 * バッファ内の展開されたセクションをすべて検出
 *
 * @param bufferLines バッファの全行
 * @returns 検出されたセクションの配列
 */
export function detectExpandedSections(bufferLines: string[]): ExpandedSection[] {
  const sections: ExpandedSection[] = [];
  let i = 0;

  while (i < bufferLines.length) {
    const line = bufferLines[i];

    if (isStartMarker(line)) {
      const filePath = extractFilePath(line);
      if (!filePath) {
        i++;
        continue;
      }

      const startLine = i;
      const contentLines: string[] = [];
      let endLine = -1;

      // 終了マーカーを探す
      for (let j = i + 1; j < bufferLines.length; j++) {
        if (isEndMarker(bufferLines[j])) {
          endLine = j;
          break;
        }
        contentLines.push(unwrapContentLine(bufferLines[j]));
      }

      // 終了マーカーが見つからなかった場合はスキップ
      if (endLine === -1) {
        i++;
        continue;
      }

      sections.push({
        filePath,
        startLine,
        endLine,
        content: contentLines.join("\n"),
      });

      // 終了マーカーの次から継続
      i = endLine + 1;
    } else {
      i++;
    }
  }

  return sections;
}

/**
 * 保存時の同期処理
 *
 * 検出されたセクションを逆順で処理し、
 * 各セクションの内容を参照先ファイルに書き込みます。
 *
 * @param bufferLines バッファの全行
 * @param baseDir ベースディレクトリ（相対パス解決用、未使用）
 * @param writeFile ファイル書き込み関数
 * @returns 同期結果の配列
 */
export async function syncOnSave(
  bufferLines: string[],
  _baseDir: string,
  writeFile: (path: string, content: string) => Promise<void>,
): Promise<SyncResult[]> {
  const sections = detectExpandedSections(bufferLines);

  // 逆順で処理（後ろから削除しないとインデックスがずれる）
  const reversedSections = [...sections].reverse();
  const results: SyncResult[] = [];

  for (const section of reversedSections) {
    try {
      await writeFile(section.filePath, section.content);
      results.push({
        success: true,
        filePath: section.filePath,
        linesRemoved: section.endLine - section.startLine + 1,
        startLine: section.startLine,
        endLine: section.endLine,
      });
    } catch (error) {
      results.push({
        success: false,
        filePath: section.filePath,
        linesRemoved: 0,
        startLine: section.startLine,
        endLine: section.endLine,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return results;
}
