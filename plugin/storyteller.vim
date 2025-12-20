" Street Storyteller - Neovim Plugin
" 物語作成支援ツール「street-storyteller」のNeovim統合

if exists('g:loaded_storyteller')
  finish
endif
let g:loaded_storyteller = 1

" バージョン要件チェック
if !has('nvim-0.9')
  echohl ErrorMsg
  echomsg '[storyteller] Neovim 0.9+ required'
  echohl None
  finish
endif

" デフォルト設定
let g:storyteller_openrouter_key = get(g:, 'storyteller_openrouter_key', $OPENROUTER_API_KEY)
let g:storyteller_model = get(g:, 'storyteller_model', 'anthropic/claude-3.5-sonnet')

" フローティングウィンドウ設定
let g:storyteller_float_width = get(g:, 'storyteller_float_width', 60)
let g:storyteller_float_height = get(g:, 'storyteller_float_height', 20)
let g:storyteller_float_border = get(g:, 'storyteller_float_border', 'rounded')

" 簡潔モード設定
let g:storyteller_concise_mode = get(g:, 'storyteller_concise_mode', v:true)
let g:storyteller_max_response_chars = get(g:, 'storyteller_max_response_chars', 300)

" コンテキスト設定
let g:storyteller_context_lines = get(g:, 'storyteller_context_lines', 50)

" Plugマッピング
nnoremap <silent> <Plug>(storyteller-director) :StoryDirector<CR>
nnoremap <silent> <Plug>(storyteller-validate) :StoryValidate<CR>
vnoremap <silent> <Plug>(storyteller-improve) :'<,'>StoryImprove<CR>
nnoremap <silent> <Plug>(storyteller-improve) :StoryImprove<CR>
nnoremap <Plug>(storyteller-ask) :StoryAsk<Space>

" ファイル参照展開Plugマッピング
nnoremap <silent> <Plug>(storyteller-expand) :StorytellerExpand<CR>
nnoremap <silent> <Plug>(storyteller-collapse) :StorytellerCollapse<CR>
nnoremap <silent> <Plug>(storyteller-expand-all) :StorytellerExpandAll<CR>
nnoremap <silent> <Plug>(storyteller-collapse-all) :StorytellerCollapseAll<CR>

" デフォルトキーマッピング（g:storyteller_no_default_keymaps で無効化可能）
if !get(g:, 'storyteller_no_default_keymaps', 0)
  " Markdownファイルでのみ有効
  augroup storyteller_keymaps
    autocmd!
    autocmd FileType markdown nmap <buffer> <Leader>sd <Plug>(storyteller-director)
    autocmd FileType markdown nmap <buffer> <Leader>sv <Plug>(storyteller-validate)
    autocmd FileType markdown vmap <buffer> <Leader>si <Plug>(storyteller-improve)
    autocmd FileType markdown nmap <buffer> <Leader>si <Plug>(storyteller-improve)
    autocmd FileType markdown nmap <buffer> <Leader>sa <Plug>(storyteller-ask)
  augroup END

  " TypeScriptファイルでのファイル参照展開
  augroup storyteller_fileref_keymaps
    autocmd!
    autocmd FileType typescript nmap <buffer> <Leader>se <Plug>(storyteller-expand)
    autocmd FileType typescript nmap <buffer> <Leader>sc <Plug>(storyteller-collapse)
    autocmd FileType typescript nmap <buffer> <Leader>sE <Plug>(storyteller-expand-all)
    autocmd FileType typescript nmap <buffer> <Leader>sC <Plug>(storyteller-collapse-all)
  augroup END
endif

" ヘルスチェック関数
function! storyteller#health() abort
  call denops#request('storyteller', 'health', [])
endfunction
