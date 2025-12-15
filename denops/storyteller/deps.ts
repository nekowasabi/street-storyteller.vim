/**
 * Denops Dependencies
 * 外部依存関係を一元管理
 */

// Denops Standard Library
export {
  type Denops,
} from "https://deno.land/x/denops_std@v6.5.1/mod.ts";

export * as fn from "https://deno.land/x/denops_std@v6.5.1/function/mod.ts";
export * as vars from "https://deno.land/x/denops_std@v6.5.1/variable/mod.ts";
export * as batch from "https://deno.land/x/denops_std@v6.5.1/batch/mod.ts";
export * as helper from "https://deno.land/x/denops_std@v6.5.1/helper/mod.ts";
export * as autocmd from "https://deno.land/x/denops_std@v6.5.1/autocmd/mod.ts";

// Standard Library
export { ensure, is } from "https://deno.land/x/unknownutil@v3.18.1/mod.ts";
