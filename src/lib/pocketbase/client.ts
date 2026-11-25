import PocketBase from 'pocketbase'

const pb = new PocketBase(import.meta.env.VITE_POCKETBASE_URL)
pb.autoCancellation(false)

export default pb

// Export nomeado também (fix 0.0.111): alguns módulos importam { pb }.
export { pb }
