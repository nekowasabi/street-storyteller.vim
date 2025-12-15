/**
 * Street Storyteller Denops Plugin
 * メインエントリポイント
 */

import { type Denops, ensure, is, vars } from "./deps.ts";
import { type OpenrouterConfig } from "./api/openrouter.ts";
import { executeDirector } from "./commands/director.ts";
import { executeImprove } from "./commands/improve.ts";
import { executeAsk } from "./commands/ask.ts";
import { executeValidate } from "./commands/validate.ts";

/**
 * 設定を取得
 */
async function getConfig(denops: Denops): Promise<OpenrouterConfig> {
  const apiKey = await vars.g.get(denops, "storyteller_openrouter_key", "") as string;
  const model = await vars.g.get(denops, "storyteller_model", "anthropic/claude-3.5-sonnet") as string;

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY not set. Set g:storyteller_openrouter_key or $OPENROUTER_API_KEY");
  }

  return { apiKey, model };
}

/**
 * Denopsプラグインのメインエントリポイント
 */
export async function main(denops: Denops): Promise<void> {
  // ディスパッチャーを登録
  denops.dispatcher = {
    /**
     * ディレクターコマンド
     * プロジェクト全体を分析し、概要と推奨アクションを提示
     */
    async director(): Promise<void> {
      const config = await getConfig(denops);
      await executeDirector(denops, config);
    },

    /**
     * 改善コマンド
     * 選択範囲またはカーソル行の文章改善提案を取得
     */
    async improve(): Promise<void> {
      const config = await getConfig(denops);
      await executeImprove(denops, config);
    },

    /**
     * 質問コマンド
     * 自由な質問をAIに投げかける
     */
    async ask(question: unknown): Promise<void> {
      const q = ensure(question, is.String);
      const config = await getConfig(denops);
      await executeAsk(denops, config, q);
    },

    /**
     * 検証コマンド
     * 現在のファイルの整合性チェックを実行
     */
    async validate(): Promise<void> {
      const config = await getConfig(denops);
      await executeValidate(denops, config);
    },

    /**
     * 健全性チェック
     * プラグインが正常に動作しているか確認
     */
    async health(): Promise<string> {
      const checks: string[] = [];

      // APIキーチェック
      try {
        const apiKey = await vars.g.get(denops, "storyteller_openrouter_key", "") as string;
        if (apiKey) {
          checks.push("✓ OPENROUTER_API_KEY is set");
        } else {
          checks.push("✗ OPENROUTER_API_KEY is not set");
        }
      } catch {
        checks.push("✗ Failed to check API key");
      }

      // storyteller CLIチェック
      try {
        const process = new Deno.Command("storyteller", {
          args: ["--version"],
          stdout: "piped",
          stderr: "piped",
        });
        const { success, stdout } = await process.output();
        if (success) {
          const version = new TextDecoder().decode(stdout).trim();
          checks.push(`✓ storyteller CLI: ${version}`);
        } else {
          checks.push("✗ storyteller CLI not found");
        }
      } catch {
        checks.push("✗ Failed to check storyteller CLI");
      }

      // Denoチェック
      checks.push(`✓ Deno: ${Deno.version.deno}`);

      return checks.join("\n");
    },
  };

  // Vimコマンドを登録
  await denops.cmd(`
    command! StoryDirector call denops#request('storyteller', 'director', [])
    command! -range StoryImprove call denops#request('storyteller', 'improve', [])
    command! -nargs=+ StoryAsk call denops#request('storyteller', 'ask', [<q-args>])
    command! StoryValidate call denops#request('storyteller', 'validate', [])
    command! StoryHealth echo denops#request('storyteller', 'health', [])
  `);

  // 起動メッセージ
  console.log("[storyteller] Plugin loaded successfully");
}
