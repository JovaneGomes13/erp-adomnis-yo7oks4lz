// Tomador da NFS-e pré-preenchido a partir do cliente (coleção customers)
// vinculado à venda. Só devolve campos com valor: o que o cadastro não tem
// fica vazio e editável no formulário de emissão.
export type TomadorPrefill = {
  nome?: string
  docTipo?: 'cpf' | 'cnpj'
  doc?: string
  logradouro?: string
  numero?: string
  cidade?: string
  uf?: string
  cep?: string
  email?: string
}

const onlyDigits = (v: unknown) => String(v ?? '').replace(/\D/g, '')

export const tomadorFromCustomer = (customer: any): TomadorPrefill | undefined => {
  if (!customer || typeof customer !== 'object') return undefined
  const out: TomadorPrefill = {}
  const put = (key: keyof TomadorPrefill, value: unknown) => {
    const text = String(value ?? '').trim()
    if (text) (out as Record<string, string>)[key] = text
  }
  put('nome', customer.name)
  const doc = onlyDigits(customer.document)
  if (doc) {
    out.doc = doc
    out.docTipo = doc.length === 11 ? 'cpf' : 'cnpj'
  }
  put('logradouro', customer.street)
  put('numero', customer.number)
  put('cidade', customer.city)
  put(
    'uf',
    String(customer.state ?? '')
      .trim()
      .toUpperCase(),
  )
  const cep = onlyDigits(customer.zip_code)
  if (cep) out.cep = cep
  put('email', customer.email)
  return out
}
