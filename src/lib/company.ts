import pb from '@/lib/pocketbase/client'

/**
 * MULTI-EMPRESA: helpers de escopo por empresa.
 *
 * Toda consulta/gravação de dados de negócio usa a empresa do usuário
 * autenticado (users.company). Registros legados sem company (vazio) continuam
 * visíveis para o dono — a regra de API trata company vazio como "da empresa".
 */
export function getUserCompanyId(): string | undefined {
  const c = pb.authStore.record?.company
  return c && typeof c === 'string' ? c : undefined
}

/**
 * Filtro de lista: company = empresa do usuário (ou legado sem company).
 * Sem empresa no usuário, cai no comportamento antigo (user_id only).
 */
export function companyFilter(): string {
  const c = getUserCompanyId()
  return c ? `(company = "${c}" || company = "")` : ''
}

/** Combina o filtro de empresa com filtros adicionais da consulta. */
export function withCompanyFilter(...parts: (string | undefined | false)[]): string {
  return [companyFilter(), ...parts.filter(Boolean)].join(' && ')
}

/**
 * Filtro ESTRICTO por empresa: registros SEM empresa (company vazio) NUNCA
 * aparecem. Usado em financial_categories para que árvores de seed órfãs
 * (hook legado on_user_create_seed_categories) nunca virem raízes extras na
 * árvore de categorias de nenhuma empresa, mesmo que resquícios voltem.
 * Sem empresa no usuário, mantém o comportamento antigo (sem filtro).
 */
export function strictCompanyFilter(...parts: (string | undefined | false)[]): string {
  const c = getUserCompanyId()
  const base = c ? `company = "${c}"` : ''
  return [base, ...parts.filter(Boolean)].filter(Boolean).join(' && ')
}

/**
 * Campos de criação padrão: company da empresa do usuário. O hook do servidor
 * (on_record_create_set_company.js) reforça no backend; aqui o valor já sai
 * correto na primeira gravação (o aceite exige company preenchida no create).
 */
export function withCompany<T extends Record<string, any>>(data: T): T & { company?: string } {
  const c = getUserCompanyId()
  return c ? { ...data, company: c } : data
}
