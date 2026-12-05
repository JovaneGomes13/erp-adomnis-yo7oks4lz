import pb from '@/lib/pocketbase/client'
import { resolveCompanyId } from '@/services/companies'
import type { CompanyInfo } from '@/hooks/use-auth'

/**
 * FASE 1 DO ONBOARDING — criação de empresa pelo próprio usuário.
 *
 * Serve qualquer usuário novo (prospect, demonstração, cliente externo): o
 * assistente /onboarding aparece APENAS quando users.company está vazio.
 * Usuários que já têm empresa nunca chamam nada daqui — o fluxo atual fica
 * intacto e nada de saldos/conciliação/títulos é tocado (só dados NOVOS são
 * criados, para a empresa recém-criada).
 */

/** Dígitos do CNPJ, aceitando letras nos 12 primeiros (padrão a partir de 07/2026). */
export const cnpjDigits = (value: string) => value.replace(/\W/g, '').toUpperCase()

/** Máscara de CNPJ (00.000.000/0000-00) — só reformata, autofill e paste funcionam. */
export const formatCnpj = (value: string) => {
  const chars = cnpjDigits(value).slice(0, 14)
  let out = ''
  let i = 0
  const mask = '00.000.000/0000-00'
  for (const m of mask) {
    if (i >= chars.length) break
    out += m === '0' ? chars[i++] : m
  }
  return out
}

/** Validação real dos dígitos verificadores (aceita letras nos 12 primeiros). */
export const isValidCnpj = (value: string): boolean => {
  const chars = cnpjDigits(value)
  if (chars.length !== 14) return false
  const digits = chars.slice(12)
  const calc = (base: string): string => {
    let weight = base.length - 7
    let sum = 0
    for (let i = 0; i < base.length; i++) {
      const ch = base[i]
      const v = ch >= '0' && ch <= '9' ? ch.charCodeAt(0) - 48 : (ch.charCodeAt(0) - 65) % 10
      sum += v * weight--
      if (weight < 2) weight = 9
    }
    const mod = sum % 11
    return mod < 2 ? '0' : String(11 - mod)
  }
  return digits === calc(chars.slice(0, 12)) && digits[1] === calc(chars.slice(0, 13))
}

export type CompanyType = 'comercio' | 'servicos' | 'ambos'

export type OnboardingResult = {
  company: CompanyInfo
  categoriesCreated: number
}

/**
 * Cria a empresa, vincula ao usuário logado e semeia o plano de contas
 * padrão. O seed é idempotente no backend (sai sem criar se a empresa já
 * tiver categorias), e o vínculo é regravado com valor confirmado — duplo
 * clique não cria empresa duplicada: a segunda chamada atualiza o MESMO
 * registro (update do id conhecido).
 */
export const createCompanyOnboarding = async (input: {
  name: string
  cnpj: string
  companyType: CompanyType
}): Promise<OnboardingResult> => {
  const user = pb.authStore.record
  if (!user?.id) throw new Error('Sessão expirada. Faça login novamente.')

  const alreadyLinked = resolveCompanyId(user)
  if (alreadyLinked) {
    // Usuário já tem empresa (duplo clique / duplicidade): segue com a atual.
    const c = await pb.collection('companies').getOne(alreadyLinked)
    return {
      company: {
        id: c.id,
        name: c.name || '',
        cnpj: c.cnpj || '',
        email: c.email || undefined,
        phone: c.phone || undefined,
        endereco: c.endereco || undefined,
        im: c.im || undefined,
      },
      categoriesCreated: 0,
    }
  }

  // 1) Cria a empresa (rules de companies permitem create para autenticados).
  const created = await pb.collection('companies').create({
    name: input.name.trim(),
    cnpj: input.cnpj,
    active: true,
    owner_user: user.id,
    company_type: input.companyType,
  })

  // 2) Vincula o usuário (update da própria sessão — regra id = @request.auth.id).
  await pb.collection('users').update(user.id, { company: created.id })

  // 3) Plano de contas padrão da nova empresa (idempotente no backend).
  let categoriesCreated = 0
  try {
    const res = await pb.send('/backend/v1/adomnis/onboarding/seed-categories', {
      method: 'POST',
      body: { company_id: created.id, company_type: input.companyType },
    })
    categoriesCreated = Number(res?.created) || 0
  } catch (err) {
    // Seed que falhar não bloqueia o onboarding: o usuário pode recarregar a
    // tela /onboarding depois (ele cria as que faltam — idempotente).
    console.error('Seed de categorias falhou', err)
  }

  // 4) Sessão atualizada: o authStore ganha users.company e o app sai do
  //    assistente (o guard do App.tsx redireciona para a home).
  await pb
    .collection('users')
    .authRefresh()
    .catch(() => undefined)

  return {
    company: {
      id: created.id,
      name: created.name || '',
      cnpj: created.cnpj || '',
      email: created.email || undefined,
      phone: created.phone || undefined,
      endereco: created.endereco || undefined,
      im: created.im || undefined,
    },
    categoriesCreated,
  }
}
