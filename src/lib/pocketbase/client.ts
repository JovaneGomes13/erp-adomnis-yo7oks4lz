import PocketBase from 'pocketbase'

const pb = new PocketBase(import.meta.env.VITE_POCKETBASE_URL)
pb.autoCancellation(false)

// Export default + export nomeado OBRIGATÓRIOS: ~40 arquivos fazem `import { pb }`
// (conciliação, extrato, DRE, NFSe…). Sem o nomeado o app inteiro cai no
// ErrorBoundary em TODAS as rotas — já ocorreu nas v0.0.111, 0.0.117, 0.0.119 e
// 0.0.121. NÃO REMOVER nenhuma das duas formas ao editar este arquivo.
export { pb }
export default pb
