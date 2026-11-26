import PocketBase from 'pocketbase'

const pb = new PocketBase(import.meta.env.VITE_POCKETBASE_URL)
pb.autoCancellation(false)

export default pb
// Export nomeado: a maioria dos módulos importa `import { pb }` — sem esta linha
// o carregamento do módulo falha e a rota cai no ErrorBoundary (crash 0.0.119,
// mesmo defeito do fix 0.0.111 que se perdeu do arquivo).
export { pb }
