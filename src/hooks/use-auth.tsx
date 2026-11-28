import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import pb from '@/lib/pocketbase/client'
import { resolveCompanyId } from '@/services/companies'

export type CompanyInfo = {
  id: string
  name: string
  cnpj: string
  email?: string
  phone?: string
  endereco?: string
  im?: string
}

interface AuthContextType {
  user: any
  company: CompanyInfo | null
  companyId: string | undefined
  /** Atualiza os dados da empresa em cache local (tela Minha Empresa). */
  setCompany: (c: CompanyInfo | null) => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<any>(pb.authStore.record)
  const [company, setCompany] = useState<CompanyInfo | null>(null)
  const [loading, setLoading] = useState(true)

  // Carrega a empresa do usuário (users.company -> companies). Falha é silenciosa:
  // sem empresa o app segue no modo legado (user_id only).
  const loadCompany = async (record: any) => {
    try {
      const cid = resolveCompanyId(record)
      if (cid) {
        const c = await pb.collection('companies').getOne(cid)
        setCompany({
          id: c.id,
          name: c.name || '',
          cnpj: c.cnpj || '',
          email: c.email || undefined,
          phone: c.phone || undefined,
          endereco: c.endereco || undefined,
          im: c.im || undefined,
        })
      } else {
        setCompany(null)
      }
    } catch (e) {
      console.error('Falha ao carregar a empresa do usuário', e)
      setCompany(null)
    }
  }

  useEffect(() => {
    const bootstrap = async () => {
      if (!pb.authStore.isValid) {
        // Sem sessão: limpa qualquer resíduo expirado e libera a UI —
        // as rotas protegidas redirecionam para /login. NADA de login automático.
        pb.authStore.clear()
        setLoading(false)
        return
      }
      try {
        // Sessão vinda do localStorage pode ser antiga: o record em cache pode
        // não ter users.company (gravado antes do campo existir). authRefresh
        // traz o registro atual do servidor antes de resolver a empresa.
        await pb.collection('users').authRefresh()
      } catch (e) {
        console.error('Sessão inválida/expirada — limpando authStore', e)
        pb.authStore.clear()
        setLoading(false)
        return
      }
      await loadCompany(pb.authStore.record)
      setLoading(false)
    }

    bootstrap()

    const unsubscribe = pb.authStore.onChange((_token, record) => {
      setUser(record)
      loadCompany(record)
    })

    return () => {
      unsubscribe()
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, company, companyId: company?.id, setCompany, loading }}>
      {children}
    </AuthContext.Provider>
  )
}
