/**
 * ファイル参照展開コマンド
 *
 * インライン展開・折りたたみ・保存時同期機能を提供
 */

import type { Denops } from "../deps.ts";
import {
  detectAllFileReferences,
  detectFileReference,
  isStorytellerFile,
  resolveFilePath,
} from "../file_ref/detector.ts";
import { collapseFileReference, expandFileReference } from "../file_ref/expander.ts";
import { extractFilePath, isStartMarker } from "../file_ref/marker.ts";
import { syncOnSave } from "../file_ref/sync.ts";

/**
 * バッファの全行を取得
 */
async function getBufferLines(denops: Denops): Promise<string[]> {
  const lines = await denops.call("getline", 1, "$") as string[];
  return lines;
}

/**
 * カーソル行を取得（0-indexed）
 */
async function getCursorLine(denops: Denops): Promise<number> {
  const pos = await denops.call("getcurpos") as number[];
  return pos[1] - 1; // 1-indexed -> 0-indexed
}

/**
 * 現在のバッファのファイルパスを取得
 */
async function getCurrentFilePath(denops: Denops): Promise<string> {
  return await denops.call("expand", "%:p") as string;
}

/**
 * バッファに行を挿入
 */
async function insertLines(
  denops: Denops,
  afterLine: number,
  lines: string[],
): Promise<void> {
  await denops.call("append", afterLine + 1, lines); // 1-indexed
}

/**
 * バッファから行を削除
 */
async function deleteLines(
  denops: Denops,
  startLine: number,
  endLine: number,
): Promise<void> {
  // 1-indexed
  await denops.cmd(`${startLine + 1},${endLine + 1}delete`);
}

/**
 * 展開コマンド: カーソル行のファイル参照を展開
 */
export async function executeExpand(denops: Denops): Promise<void> {
  const filePath = await getCurrentFilePath(denops);

  // storytellerディレクトリチェック
  if (!isStorytellerFile(filePath)) {
    await denops.cmd('echo "Not a storyteller file"');
    return;
  }

  const lines = await getBufferLines(denops);
  const cursorLine = await getCursorLine(denops);
  const line = lines[cursorLine];

  // ファイル参照を検出
  const ref = detectFileReference(line, cursorLine);
  if (!ref) {
    await denops.cmd('echo "No file reference found at cursor"');
    return;
  }

  // ファイルパスを解決
  const absolutePath = resolveFilePath(ref.path, filePath);

  // ファイル内容を読み込み
  let fileContent: string;
  try {
    fileContent = await Deno.readTextFile(absolutePath);
  } catch (e) {
    await denops.cmd(`echo "Failed to read file: ${absolutePath}"`);
    return;
  }

  // 展開
  const result = expandFileReference(lines, cursorLine, ref.path, fileContent);
  if (result.success && result.linesToInsert) {
    await insertLines(denops, cursorLine, result.linesToInsert);
    await denops.cmd(`echo "Expanded: ${ref.path}"`);
  }
}

/**
 * 折りたたみコマンド: カーソル位置の展開を折りたたむ
 */
export async function executeCollapse(denops: Denops): Promise<void> {
  const lines = await getBufferLines(denops);
  const cursorLine = await getCursorLine(denops);
  const filePath = await getCurrentFilePath(denops);

  // 開始マーカーを探す（カーソル行が開始マーカーか、それより前にあるか）
  let startMarkerLine = -1;
  if (isStartMarker(lines[cursorLine])) {
    startMarkerLine = cursorLine;
  } else {
    // 上方向に開始マーカーを探す
    for (let i = cursorLine - 1; i >= 0; i--) {
      if (isStartMarker(lines[i])) {
        startMarkerLine = i;
        break;
      }
    }
  }

  if (startMarkerLine === -1) {
    await denops.cmd('echo "No expanded section found"');
    return;
  }

  // 折りたたみ実行
  const result = collapseFileReference(lines, startMarkerLine);
  if (!result.success) {
    await denops.cmd(`echo "Failed to collapse: ${result.error}"`);
    return;
  }

  // ファイルに書き込み（変更があれば）
  if (result.filePath && result.extractedContent !== undefined) {
    const absolutePath = resolveFilePath(result.filePath, filePath);
    try {
      await Deno.writeTextFile(absolutePath, result.extractedContent);
    } catch (e) {
      await denops.cmd(`echo "Failed to write file: ${absolutePath}"`);
      return;
    }
  }

  // バッファから行を削除
  if (result.startLine !== undefined && result.endLine !== undefined) {
    await deleteLines(denops, result.startLine, result.endLine);
    await denops.cmd(`echo "Collapsed: ${result.filePath}"`);
  }
}

/**
 * 全展開コマンド: バッファ内の全ファイル参照を展開
 */
export async function executeExpandAll(denops: Denops): Promise<void> {
  const filePath = await getCurrentFilePath(denops);

  if (!isStorytellerFile(filePath)) {
    await denops.cmd('echo "Not a storyteller file"');
    return;
  }

  const lines = await getBufferLines(denops);
  const refs = detectAllFileReferences(lines);

  if (refs.length === 0) {
    await denops.cmd('echo "No file references found"');
    return;
  }

  // 逆順で展開（後ろからでないとインデックスがずれる）
  let expandedCount = 0;
  for (const ref of [...refs].reverse()) {
    const absolutePath = resolveFilePath(ref.path, filePath);

    try {
      const fileContent = await Deno.readTextFile(absolutePath);
      const result = expandFileReference(
        await getBufferLines(denops),
        ref.lineIndex,
        ref.path,
        fileContent,
      );

      if (result.success && result.linesToInsert) {
        await insertLines(denops, ref.lineIndex, result.linesToInsert);
        expandedCount++;
      }
    } catch {
      // ファイル読み込み失敗はスキップ
    }
  }

  await denops.cmd(`echo "Expanded ${expandedCount} file references"`);
}

/**
 * 全折りたたみコマンド: バッファ内の全展開を折りたたむ
 */
export async function executeCollapseAll(denops: Denops): Promise<void> {
  const filePath = await getCurrentFilePath(denops);
  const lines = await getBufferLines(denops);

  // 参照先ファイルへの書き込み関数
  const writeFile = async (refPath: string, content: string): Promise<void> => {
    const absolutePath = resolveFilePath(refPath, filePath);
    await Deno.writeTextFile(absolutePath, content);
  };

  const results = await syncOnSave(lines, filePath, writeFile);

  // バッファから行を削除（逆順で処理済み）
  for (const result of results) {
    if (result.success) {
      // 行を削除する前に現在のバッファ状態を取得
      // syncOnSaveが逆順で処理しているので、そのまま削除可能
      // ただし、複数セクション削除時はインデックスがずれる可能性あり
      // 実際には1セクションずつ削除してバッファを更新する必要あり
    }
  }

  // 簡易実装: 全て成功したら再読み込み（バッファ内容を再構築）
  const successCount = results.filter((r) => r.success).length;
  if (successCount > 0) {
    // 展開セクションを削除したバッファを再構築
    const currentLines = await getBufferLines(denops);
    const newLines: string[] = [];
    let i = 0;
    while (i < currentLines.length) {
      if (isStartMarker(currentLines[i])) {
        // 終了マーカーまでスキップ
        const result = collapseFileReference(currentLines.slice(i), 0);
        if (result.success && result.linesToRemove) {
          i += result.linesToRemove;
          continue;
        }
      }
      newLines.push(currentLines[i]);
      i++;
    }

    // バッファを置換
    await denops.cmd("%delete");
    if (newLines.length > 0) {
      await denops.call("setline", 1, newLines);
    }

    await denops.cmd(`echo "Collapsed ${successCount} sections and saved to files"`);
  } else {
    await denops.cmd('echo "No expanded sections found"');
  }
}
