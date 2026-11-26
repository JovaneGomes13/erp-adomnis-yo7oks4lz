import PocketBase from 'pocketbase'

const pb = new PocketBase(import.meta.env.VITE_POCKETBASE_URL)
pb.autoCancellation(false)

export default pb
// Export nomeado também — vários módulos usam `import { pb }`; sem esta linha o app inteiro cai no ErrorBoundary (crash v0.0.111/0.0.119/0.0.122+).
export { pb }
