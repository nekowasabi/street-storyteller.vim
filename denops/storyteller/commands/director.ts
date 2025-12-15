/**
 * Story Director Command
 * プロジェクト全体を把握したディレクターとしての応答を提供
 */

import { type Denops } from "../deps.ts";
import {
  buildMessages,
  callOpenrouter,
  type OpenrouterConfig,
} from "../api/openrouter.ts";
import {
  collectFullContext,
  formatContext,
} from "../context/collector.ts";
import { DIRECTOR_SYSTEM_PROMPT } from "../prompts.ts";
import { showFloatWindow } from "../ui/float_window.ts";

/**
 * ディレクターコマンドを実行
 */
export async function executeDirector(
  denops: Denops,
  config: OpenrouterConfig,
): Promise<void> {
  try {
    // ローディング表示
    await denops.cmd('echo "Story Director: 分析中..."');

    // コンテキスト収集
    const context = await collectFullContext(denops, { includeProject: true });
    const contextStr = formatContext(context);

    // メッセージ構築
    const messages = buildMessages(
      DIRECTOR_SYSTEM_PROMPT,
      "現在のプロジェクト状況を分析し、概要と推奨アクションを教えてください。",
      contextStr,
    );

    // API呼び出し
    const response = await callOpenrouter({
      config,
      messages,
      maxTokens: 1024,
      temperature: 0.7,
    });

    // 結果表示
    await showFloatWindow(denops, response.content, {
      title: "Story Director",
    });
  } catch (error) {
    const errorMessage = error instanceof Error
      ? error.message
      : "Unknown error";
    await denops.cmd(`echohl ErrorMsg | echo "Error: ${errorMessage}" | echohl None`);
  }
}
