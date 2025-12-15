/**
 * Story Improve Command
 * 選択範囲またはカーソル行の文章改善提案を取得
 */

import { type Denops, fn } from "../deps.ts";
import {
  buildMessages,
  callOpenrouter,
  type OpenrouterConfig,
} from "../api/openrouter.ts";
import {
  collectBufferContext,
  getVisualSelection,
} from "../context/collector.ts";
import { IMPROVE_SYSTEM_PROMPT } from "../prompts.ts";
import { showFloatWindow } from "../ui/float_window.ts";

/**
 * 改善コマンドを実行
 */
export async function executeImprove(
  denops: Denops,
  config: OpenrouterConfig,
): Promise<void> {
  try {
    // ローディング表示
    await denops.cmd('echo "Story Improve: 改善案を生成中..."');

    // 選択範囲またはカーソル行を取得
    let targetText = await getVisualSelection(denops);

    if (!targetText) {
      // 選択がなければカーソル行を取得
      const currentLine = await fn.getline(denops, ".") as string;
      targetText = currentLine;
    }

    if (!targetText || targetText.trim() === "") {
      await denops.cmd('echohl WarningMsg | echo "改善対象のテキストがありません" | echohl None');
      return;
    }

    // バッファコンテキストを取得（前後の文脈用）
    const bufferContext = await collectBufferContext(denops);
    const lines = bufferContext.content.split("\n");
    const cursorLine = bufferContext.cursorLine;

    // 前後5行を文脈として取得
    const start = Math.max(0, cursorLine - 5);
    const end = Math.min(lines.length, cursorLine + 5);
    const surroundingContext = lines.slice(start, end).join("\n");

    // メッセージ構築
    const prompt = `以下のテキストの改善案を提案してください。

## 改善対象
\`\`\`
${targetText}
\`\`\`

## 前後の文脈
\`\`\`
${surroundingContext}
\`\`\``;

    const messages = buildMessages(IMPROVE_SYSTEM_PROMPT, prompt);

    // API呼び出し
    const response = await callOpenrouter({
      config,
      messages,
      maxTokens: 1024,
      temperature: 0.8,
    });

    // 結果表示
    await showFloatWindow(denops, response.content, {
      title: "Story Improve",
    });
  } catch (error) {
    const errorMessage = error instanceof Error
      ? error.message
      : "Unknown error";
    await denops.cmd(`echohl ErrorMsg | echo "Error: ${errorMessage}" | echohl None`);
  }
}
