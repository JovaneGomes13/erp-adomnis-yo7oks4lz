import PocketBase from 'pocketbase'

const pb = new PocketBase(import.meta.env.VITE_POCKETBASE_URL)
pb.autoCancellation(false)

export default pb

// Named export — muitos arquivos importam `import { pb } from ...`;
// sem esta linha o build falha com MISSING_EXPORT e derruba todas as rotas.
export { pb }
