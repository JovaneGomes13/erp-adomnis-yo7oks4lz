/**
 * NORMALIZAÇÃO DE DADOS DO FORNECEDOR VINDO DO XML DE NFe (Compras → Importar XML).
 *
 * Formata CNPJ/CPF e telefone com as mesmas máscaras do cadastro manual
 * (FornecedorFormModal usa br-format) e limpa o zero à esquerda do DDD que
 * alguns emissores gravam no XML (ex.: "011999990000" → "(11) 99999-0000").
 */

import { formatCpfCnpj, formatPhone } from '@/lib/br-format'
import { sanitizeTextField } from '@/lib/normalize-text'

/** Documento do fornecedor formatado (máscara pt-BR); vazio → ''. */
export function supplierDocumentOf(raw: unknown): string {
  const t = sanitizeTextField(raw)
  return t ? formatCpfCnpj(t) : ''
}

/** Telefone sem zero à esquerda do DDD e com máscara (00) 00000-0000. */
export function supplierPhoneOf(raw: unknown): string {
  let t = sanitizeTextField(raw)
  // Zero à esquerda do DDD: "011 99999-0000" → "11 99999-0000".
  t = t.replace(/^0(\d)/, '$1')
  return t ? formatPhone(t) : ''
}
