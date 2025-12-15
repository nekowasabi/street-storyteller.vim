" Street Storyteller - Autoload Functions
" 遅延ロード用の関数群

" ヘルスチェック
function! storyteller#health() abort
  return denops#request('storyteller', 'health', [])
endfunction

" 設定取得ヘルパー
function! storyteller#get_config() abort
  return {
    \ 'api_key': g:storyteller_openrouter_key,
    \ 'model': g:storyteller_model,
    \ 'float_width': g:storyteller_float_width,
    \ 'float_height': g:storyteller_float_height,
    \ 'concise_mode': g:storyteller_concise_mode,
    \ }
endfunction
