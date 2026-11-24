import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import pb from '@/lib/pocketbase/client'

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
      const cid = record?.company
      if (cid && typeof cid === 'string') {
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
    const autoLogin = async () => {
      if (!pb.authStore.isValid) {
        try {
          await pb
            .collection('users')
            .authWithPassword('jovanegomes13@hotmail.com', 'securepassword123')
        } catch (e) {
          console.error('Auto login failed', e)
        }
      }
      await loadCompany(pb.authStore.record)
      setLoading(false)
    }

    autoLogin()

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
