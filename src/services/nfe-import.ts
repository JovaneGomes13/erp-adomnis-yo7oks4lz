import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'
import type { ParsedXML } from '@/lib/xml-parser'
import { normalizeText, sanitizeTextField } from '@/lib/normalize-text'

/**
 * IMPORTAÇÃO DE XML DE NFe (Compras → Importar XML).
 *
 * Toda a lógica de gravação vive aqui para que a tela só orquestre e exiba o
 * log. Regras de robustez aprendidas do erro "Failed to create record":
 * - Campos REQUIRED das coleções (suppliers.document/name, accounts_payable
 *   .description/amount/due_date/user_id) recebem fallback garantidamente
 *   preenchido — XML malformado ou incompleto não pode estourar validação.
 * - TODO campo text enviado às coleções passa por sanitizeTextField
 *   (String(v ?? '').trim()), porque valores não-texto vindos do emitente do
 *   XML (objeto/array de tags repetidas, CPF+CNPJ juntos) são truthy e
 *   furavam o fallback `||`, estourando validação 400 do PocketBase.
 * - Falha ao criar o fornecedor NÃO aborta a importação: vira linha de erro no
 *   log (com o motivo exato por campo via describeRecordCreateError) e as
 *   parcelas seguem sem supplier_id (relação opcional).
 * - Falha em um item não aborta os demais (log por item).
 */
export type ImportLog = {
  name: string
  status: 'success' | 'error'
  details: string
}

export type ImportResult = {
  logs: ImportLog[]
  processedItems: number
  financialsCreated: number
  totalNF: number
  supplierOk: boolean
}

const esc = (s: unknown) => String(s ?? '').replace(/'/g, "\\'")

const num = (v: unknown): number => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

/** ISO válido ou fallback (datas vazias/malformadas do XML não podem quebrar). */
const isoDateOf = (raw: string, fallbackIso: string): string => {
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? fallbackIso : d.toISOString()
}

/** Mensagem completa do PocketBase: erro genérico + validações por campo. */
export function describeImportError(e: any): string {
  const fields = e?.response?.data
  if (fields && typeof fields === 'object') {
    const parts = Object.entries(fields).map(
      ([k, v]: [string, any]) => `${k}: ${v?.message || 'inválido'}`,
    )
    if (parts.length) return parts.join(' | ')
  }
  return e?.response?.message || e?.message || 'Erro desconhecido'
}

export async function runNfeImport(
  parsedData: ParsedXML,
  category: string,
  userId: string,
): Promise<ImportResult> {
  const logs: ImportLog[] = []
  const nfeKey = parsedData.nfeKey || ''
  const nfSuffix = nfeKey ? nfeKey.slice(-9) : parsedData.invoiceNumber || 'NFe'
  const nowIso = new Date().toISOString()
  const emitente = (parsedData?.emitente ?? {}) as ParsedXML['emitente']

  // 1) Duplicidade: mesma chave de NFe já importada para este usuário.
  const existing = await pb.collection('accounts_payable').getList(1, 1, {
    filter: withCompanyFilter(`xml_reference = '${esc(nfeKey)}' && user_id = '${esc(userId)}'`),
  })
  const existingRows: any[] = Array.isArray(existing)
    ? existing
    : Array.isArray((existing as any)?.items)
      ? (existing as any).items
      : []
  if (existingRows.length > 0) {
    throw new Error('Esta NFe já foi importada anteriormente.')
  }

  // 2) Fornecedor: busca pelo documento; cria com fallbacks nos required.
  let supplier: any = null
  const doc = normalizeText(emitente.cnpj)
  const nome = normalizeText(emitente.nome)
  try {
    if (doc) {
      const records = await pb.collection('suppliers').getList(1, 1, {
        filter: withCompanyFilter(`document = '${esc(doc)}' && user_id = '${esc(userId)}'`),
      })
      const supRows: any[] = Array.isArray(records)
        ? records
        : Array.isArray((records as any)?.items)
          ? (records as any).items
          : []
      if (supRows.length > 0) supplier = supRows[0]
    }
  } catch {
    // lookup falhou (ex.: filtro/empresa) — segue para o create
  }

  if (!supplier) {
    try {
      supplier = await pb.collection('suppliers').create(
        withCompany({
          user_id: userId,
          document: sanitizeTextField(doc, `SEM-DOC-${nfSuffix}`),
          name: sanitizeTextField(nome, `Fornecedor NF ${nfSuffix}`),
          phone: sanitizeTextField(emitente.fone),
          zip_code: sanitizeTextField(emitente.cep),
          street: sanitizeTextField(emitente.logradouro),
          number: sanitizeTextField(emitente.numero),
          complement: sanitizeTextField(emitente.complemento),
          neighborhood: sanitizeTextField(emitente.bairro),
          city: sanitizeTextField(emitente.municipio),
          state: sanitizeTextField(emitente.uf),
          status: 'Ativo',
        }),
      )
    } catch (e) {
      logs.push({
        name: nome || doc || 'Fornecedor',
        status: 'error',
        details: `Fornecedor não criado: ${describeImportError(e)}`,
      })
    }
  }

  // 3) Produtos: atualiza estoque/custo do existente ou cria novo.
  let processedItemsCount = 0
  for (const prod of parsedData.produtos) {
    try {
      const qCom = num(prod.qCom)
      const vUnCom = num(prod.vUnCom)
      const safeSku = esc(prod.cProd)
      const safeName = esc(prod.xProd)
      let product: any = null
      try {
        const pRecords = await pb.collection('products').getList(1, 1, {
          filter: withCompanyFilter(
            `(sku = '${safeSku}' || name = '${safeName}') && user_id = '${esc(userId)}'`,
          ),
        })
        const prodRows: any[] = Array.isArray(pRecords)
          ? pRecords
          : Array.isArray((pRecords as any)?.items)
            ? (pRecords as any).items
            : []
        if (prodRows.length > 0) product = prodRows[0]
      } catch {
        // lookup falhou — segue para o create
      }

      if (product) {
        const currentStock = num(product.stock)
        const currentCost = num(product.cost_price)
        const newTotalQty = currentStock + qCom
        const newCost =
          newTotalQty > 0 ? (currentStock * currentCost + qCom * vUnCom) / newTotalQty : vUnCom
        await pb.collection('products').update(product.id, {
          stock: newTotalQty,
          cost_price: newCost,
          ncm: sanitizeTextField(prod.ncm, sanitizeTextField(product.ncm)),
        })
        logs.push({
          name: prod.xProd,
          status: 'success',
          details: `Estoque atualizado (+${qCom})`,
        })
        processedItemsCount++
      } else {
        await pb.collection('products').create(
          withCompany({
            user_id: userId,
            name: sanitizeTextField(prod.xProd, `Item ${safeSku || nfSuffix}`),
            sku: sanitizeTextField(prod.cProd, `IMP-${nfSuffix}-${processedItemsCount + 1}`),
            price: vUnCom * 1.5,
            cost_price: vUnCom,
            stock: qCom,
            ncm: sanitizeTextField(prod.ncm),
            unit_of_measure: sanitizeTextField(prod.uCom, 'UN'),
            status: 'Ativo',
            item_kind: 'produto',
          }),
        )
        logs.push({
          name: prod.xProd,
          status: 'success',
          details: `Novo produto criado (Qtd: ${qCom})`,
        })
        processedItemsCount++
      }
    } catch (e) {
      logs.push({
        name: prod.xProd,
        status: 'error',
        details: describeImportError(e),
      })
    }
  }

  // 4) Contas a pagar: uma por parcela da cobrança (categoria escolhida).
  let financialsCreated = 0
  const parcelas = parsedData.cobranca.length
    ? parsedData.cobranca
    : [{ nDup: '001', dVenc: parsedData.issueDate || '', vDup: parsedData.totalNF }]
  for (const dup of parcelas) {
    try {
      await pb.collection('accounts_payable').create(
        withCompany({
          user_id: userId,
          ...(supplier ? { supplier_id: supplier.id } : {}),
          description: `NF ${nfSuffix} - Parc ${dup.nDup || '001'}`,
          amount: num(dup.vDup) || num(parsedData.totalNF),
          due_date: isoDateOf(dup.dVenc, nowIso),
          status: 'Pendente',
          category,
          xml_reference: nfeKey,
        }),
      )
      financialsCreated++
    } catch (e) {
      logs.push({
        name: `Parcela ${dup.nDup || '001'}`,
        status: 'error',
        details: describeImportError(e),
      })
    }
  }

  return {
    logs,
    processedItems: processedItemsCount,
    financialsCreated,
    totalNF: num(parsedData.totalNF),
    supplierOk: !!supplier,
  }
}
