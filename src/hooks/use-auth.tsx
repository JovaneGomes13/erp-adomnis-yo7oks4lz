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
  /** Município do emitente (NFe leiaute 4.00 — cMunFG/cMun). */
  city?: string
  /** UF do emitente (sigla, ex.: "CE") — usada com city no lookup IBGE. */
  state?: string
  /** Código IBGE do município (7 dígitos) quando resolvido no formulário. */
  ibge_code?: string
  /** Bairro do emitente (NFe enderEmit/xBairro) — companies.neighborhood. */
  neighborhood?: string
  /** Número do endereço do emitente (NFe enderEmit/nro) — companies.address_number. */
  address_number?: string
  /** CEP do emitente (8 dígitos; máscara 00000-000 só na UI) — companies.zip. */
  zip?: string
  /** MODO MEI: 'completa' (padrão/legado) | 'mei' — controla o menu enxuto. */
  profile?: 'completa' | 'mei'
  /** Início do trial de 30 dias (só empresas profile='mei'). */
  trial_started_at?: string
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
          profile: c.profile === 'mei' ? 'mei' : 'completa',
          trial_started_at: c.trial_started_at || undefined,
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
        // Sessão inválida/expirada: limpa TUDO (token + localStorage podre) —
        // o guard (RequireAuth) manda para /login. Falha de rede momentânea
        // também cai aqui: melhor relogar do que renderizar com sessão podre.
        console.error('Sessão inválida/expirada — limpando authStore', e)
        try {
          pb.authStore.clear()
        } catch {
          /* authStore corrompido além do clear: segue sem sessão */
        }
        setLoading(false)
        return
      }
      try {
        await loadCompany(pb.authStore.record)
      } catch (e) {
        // Falha ao carregar a empresa NUNCA pode quebrar a renderização:
        // segue sem companyId (guard manda ao /onboarding).
        console.error('Falha ao resolver empresa no bootstrap', e)
        setCompany(null)
      }
      setLoading(false)
    }

    bootstrap()

    const unsubscribe = pb.authStore.onChange((_token, record) => {
      setUser(record)
      // O callback do authStore roda fora do React (ex.: token morto detectado
      // em outra aba/request): qualquer falha aqui derrubaria a rota atual no
      // ErrorBoundary. Isolada — o erro é logado, a UI segue de pé.
      try {
        void loadCompany(record)
      } catch (e) {
        console.error('Falha ao recarregar empresa no onChange do authStore', e)
      }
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
