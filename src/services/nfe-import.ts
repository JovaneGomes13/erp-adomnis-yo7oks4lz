import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'
import type { ParsedXML } from '@/lib/xml-parser'
import { normalizeText, sanitizeTextField, sanitizeNumberField } from '@/lib/normalize-text'
import { supplierDocumentOf, supplierPhoneOf } from '@/lib/supplier-format'

/**
 * IMPORTAÇÃO DE XML DE NFe (Compras → Importar XML).
 *
 * Toda a lógica de gravação vive aqui para que a tela só orquestre e exiba o
 * log. Regras de robustez aprendidas do erro "Failed to create record":
 * - Campos REQUIRED das coleções (suppliers.document/name, accounts_payable
 *   .description/amount/due_date/user_id) recebem fallback garantidamente
 *   preenchido — XML malformado ou incompleto não pode estourar validação.
 * - TODO payload enviado às coleções é 100% primitivo: campos text passam por
 *   sanitizeTextField, números por sanitizeNumberField (Number finito) — valores
 *   não-texto vindos do emitente do XML (objeto/array de tags repetidas,
 *   CPF+CNPJ juntos) são truthy e furavam o fallback `||`, estourando 400.
 * - Falha ao criar o fornecedor NÃO aborta a importação: vira linha de erro no
 *   log (com o motivo exato por campo via describeImportError) e as parcelas
 *   seguem sem supplier_id (relação opcional).
 * - Falha em um item não aborta os demais (log por item).
 *
 * FORNECEDOR FORMATADO: document sai com máscara pt-BR (15.233.553/0001-61),
 * phone sem zero à esquerda do DDD e com máscara ((11) 99999-0000), contato
 * (xContato) e e-mail preenchidos quando o XML os traz — mesmo formato do
 * cadastro manual (FornecedorFormModal / br-format). Ver supplier-format.ts.
 *
 * REIMPORTAÇÃO DE NFe JÁ IMPORTADA (fix "fornecedor nunca criado"):
 * quando a checagem por xml_reference encontra parcelas anteriores, em vez de
 * abortar o fluxo verifica se a importação anterior ficou INCOMPLETA e
 * completa só o que falta:
 * - fornecedor ausente → cria com os mesmos fallbacks de document/name;
 * - parcelas da mesma NFe sem supplier_id → vincula o fornecedor criado
 *   (APENAS o campo supplier_id — nunca valores, status, datas ou
 *   movimentações; parcelas já vinculadas não são tocadas);
 * - parcelas que falharam na 1ª vez (ex.: descrição/parcela faltando na base)
 *   e não existem na base → cria (idempotente por nDup);
 * - produtos NUNCA são duplicados nem somados de novo (estoque não muda).
 * Se tudo já estiver completo (fornecedor ok e todas as parcelas vinculadas),
 * mantém o aviso "Esta NFe já foi importada anteriormente." sem gravar nada.
 *
 * DEDUP DO FORNECEDOR (document): fornecedores criados por versões antigas
 * da importação (e alguns cadastros manuais) estão SEM máscara; os novos saem
 * COM máscara (mesmo formato do cadastro manual). O lookup bate nos DOIS
 * formatos (document = mascarado || document = dígitos puros) para nunca
 * criar duplicado e nunca esbarrar no on_document_unique / índice único.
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
  /** true quando a reimportação detectou importação anterior incompleta e a completou. */
  completedFromPartial?: boolean
}

const esc = (s: unknown) => String(s ?? '').replace(/'/g, "\\'")

/** Extrai rows de qualquer shape de resposta do SDK (array ou ListResult). */
const rowsOf = (res: unknown): any[] => {
  if (Array.isArray(res)) return res as any[]
  const items = (res as { items?: unknown })?.items
  return Array.isArray(items) ? (items as any[]) : []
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
  return describeImportErrorFull(e)
}

/**
 * Erro COMPLETO e serializado, campo a campo (data), mais status/message —
 * o 400 "Failed to create record." genérico nunca mais chega ao usuário sem
 * o motivo real (o Log de Importação mostra esta linha quando a forma curta
 * não revela nada de campo).
 */
export function describeImportErrorFull(e: any): string {
  const base = e?.response?.message || e?.message || 'Erro desconhecido'
  const parts: string[] = []
  const status = e?.status ?? e?.response?.status
  if (status !== undefined) parts.push(`HTTP ${status}`)
  parts.push(base)
  const data = e?.response?.data
  if (data && typeof data === 'object') {
    const fieldParts = Object.entries(data).map(
      ([k, v]: [string, any]) => `${k}: ${v?.message || 'inválido'}`,
    )
    if (fieldParts.length) parts.push(`campos → ${fieldParts.join(' | ')}`)
  } else if (data !== undefined && data !== null) {
    parts.push(`data=${JSON.stringify(data)}`)
  }
  if (!e?.response?.data || Object.keys(e?.response?.data || {}).length === 0) {
    // Sem validação de campo: serializa o contexto essencial do erro (NUNCA
    // config/headers/request — o header Authorization do axios carrega o token
    // de sessão e não pode vazar para o Log de Importação).
    try {
      const safe = {
        status: e?.response?.status,
        statusText: e?.response?.statusText,
        message: e?.message,
        url: e?.response?.config?.url,
        method: e?.response?.config?.method,
        cause: e?.cause ? String(e.cause) : undefined,
      }
      const full = JSON.stringify(safe)
      if (full && full !== '{}') parts.push(full)
    } catch {
      /* serialização indisponível — mantém o que já há */
    }
  }
  return parts.join(' — ')
}

/**
 * Cria o fornecedor com payload 100% primitivo (sanitizeTextField em TODO
 * campo text, inclusive os fallbacks dos required).
 */
async function createSupplierFromEmitente(
  emitente: ParsedXML['emitente'],
  userId: string,
  nfSuffix: string,
): Promise<any> {
  // Documento mascarado (15.233.553/0001-61) — MESMO formato do cadastro
  // manual; SEM-DOC só quando o XML não trouxe documento algum.
  const doc = supplierDocumentOf(emitente.cnpj) || `SEM-DOC-${nfSuffix}`
  return pb.collection('suppliers').create(
    withCompany({
      user_id: userId,
      document: doc,
      name: sanitizeTextField(emitente.nome, `Fornecedor NF ${nfSuffix}`),
      contact_name: sanitizeTextField(emitente.contato),
      email: sanitizeTextField(emitente.email),
      phone: supplierPhoneOf(emitente.fone),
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
}

/**
 * Cria o fornecedor com RETRY de payload mínimo: se o create completo falhar
 * com 400 sem detalhe de campo (causa fora da validação — ex.: campo não
 * primitivo, texto gigante), tenta de novo só com os campos REQUIRED + status,
 * garantindo que o fornecedor nasça e as parcelas possam ser vinculadas.
 */
async function createSupplierResilient(
  emitente: ParsedXML['emitente'],
  userId: string,
  nfSuffix: string,
): Promise<any> {
  try {
    return await createSupplierFromEmitente(emitente, userId, nfSuffix)
  } catch (fullErr) {
    const docMin = supplierDocumentOf(emitente.cnpj) || `SEM-DOC-${nfSuffix}`
    const nameMin = sanitizeTextField(emitente.nome, `Fornecedor NF ${nfSuffix}`)
    try {
      return await pb.collection('suppliers').create(
        withCompany({
          user_id: userId,
          document: docMin,
          name: nameMin,
          status: 'Ativo',
        }),
      )
    } catch {
      // Mínimo também falhou: o erro real é o do payload completo (mais rico).
      throw fullErr
    }
  }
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
  const doc = supplierDocumentOf(emitente.cnpj) // mascarado, mesmo formato do cadastro manual
  const docDigits = doc.replace(/\D/g, '') // dígitos puros — fornecedores legados sem máscara
  const nome = sanitizeTextField(emitente.nome)

  // 1) Duplicidade: mesma chave de NFe já importada para este usuário.
  const existing = await pb.collection('accounts_payable').getList(1, 1, {
    filter: withCompanyFilter(`xml_reference = '${esc(nfeKey)}' && user_id = '${esc(userId)}'`),
  })
  const existingRows = rowsOf(existing)

  // Contas a pagar já criadas por esta NFe — só carregadas quando há
  // duplicidade (caso da reimportação; na importação inédita não há nada).
  let priorRows: any[] = []
  let priorHadSupplier = false
  if (existingRows.length > 0) {
    const prior = await pb.collection('accounts_payable').getFullList({
      filter: withCompanyFilter(`xml_reference = '${esc(nfeKey)}' && user_id = '${esc(userId)}'`),
      sort: '-created',
    })
    priorRows = rowsOf(prior)
    priorHadSupplier = priorRows.some((r) => !!r?.supplier_id)
  }

  // 2) Fornecedor: busca pelo documento nos DOIS formatos (mascarado e dígitos
  //    puros — fornecedores legados/alguns cadastros manuais estão sem máscara);
  //    cria com fallbacks nos required.
  let supplier: any = null
  try {
    if (doc) {
      const records = await pb.collection('suppliers').getList(1, 1, {
        filter: withCompanyFilter(
          `(document = '${esc(doc)}' || document = '${esc(docDigits)}') && user_id = '${esc(userId)}'`,
        ),
      })
      const supRows = rowsOf(records)
      if (supRows.length > 0) supplier = supRows[0]
    }
  } catch {
    // lookup falhou (ex.: filtro/empresa) — segue para o create
  }

  // Parcelas esperadas do XML (idempotência da reimportação usa nDup).
  const parcelas = parsedData.cobranca.length
    ? parsedData.cobranca
    : [{ nDup: '001', dVenc: parsedData.issueDate || '', vDup: parsedData.totalNF }]

  // Caso 2 do fluxo: NFe já importada e COMPLETA → aviso, sem gravar nada.
  if (existingRows.length > 0 && supplier && priorHadSupplier) {
    throw new Error('Esta NFe já foi importada anteriormente.')
  }

  // Caso 1: importação anterior incompleta (fornecedor não criado e/ou
  // parcelas sem supplier_id) → completa o que falta, sem duplicar nada.
  let completedFromPartial = false
  if (existingRows.length > 0) {
    completedFromPartial = true

    // 2a) Fornecedor faltando: cria com os mesmos fallbacks da 1ª importação.
    if (!supplier) {
      try {
        supplier = await createSupplierResilient(emitente, userId, nfSuffix)
        logs.push({
          name: nome || doc || 'Fornecedor',
          status: 'success',
          details: `Fornecedor criado ao completar a importação anterior (a 1ª tentativa não o criou).`,
        })
      } catch (e) {
        logs.push({
          name: nome || doc || 'Fornecedor',
          status: 'error',
          details: `Fornecedor não criado: ${describeImportErrorFull(e)}`,
        })
      }
    }

    // 2b) Parcelas da NFe sem supplier_id: vincula APENAS o supplier_id
    //     (nunca valores, status, datas ou movimentações).
    if (supplier) {
      for (const row of priorRows) {
        try {
          if (row?.supplier_id) continue
          await pb.collection('accounts_payable').update(row.id, { supplier_id: supplier.id })
          logs.push({
            name: row?.description || 'Parcela',
            status: 'success',
            details: 'Fornecedor vinculado à parcela existente.',
          })
        } catch (e) {
          logs.push({
            name: row?.description || 'Parcela',
            status: 'error',
            details: `Não foi possível vincular o fornecedor: ${describeImportErrorFull(e)}`,
          })
        }
      }
    }

    // 2c) Parcela esperada no XML que não existe na base (ex.: create falhou
    //     na 1ª importação): cria idempotente por nDup — nunca duplica.
    const existingDups = new Set(
      priorRows.map((r) =>
        String(r?.description || '')
          .trim()
          .toLowerCase(),
      ),
    )
    for (const dup of parcelas) {
      const desc = `NF ${nfSuffix} - Parc ${dup.nDup || '001'}`
      if (existingDups.has(desc.trim().toLowerCase())) continue
      try {
        await pb.collection('accounts_payable').create(
          withCompany({
            user_id: userId,
            ...(supplier ? { supplier_id: supplier.id } : {}),
            description: desc,
            amount: sanitizeNumberField(dup.vDup, 0) || sanitizeNumberField(parsedData.totalNF, 0),
            due_date: isoDateOf(dup.dVenc, nowIso),
            status: 'Pendente',
            category,
            xml_reference: nfeKey,
          }),
        )
        logs.push({
          name: desc,
          status: 'success',
          details: 'Parcela faltante da importação anterior criada.',
        })
      } catch (e) {
        logs.push({
          name: desc,
          status: 'error',
          details: describeImportErrorFull(e),
        })
      }
    }

    return {
      logs,
      processedItems: 0,
      financialsCreated: priorRows.length,
      totalNF: sanitizeNumberField(parsedData.totalNF, 0),
      supplierOk: !!supplier,
      completedFromPartial,
    }
  }

  // -------- Importação inédita (xml_reference novo) --------

  if (!supplier) {
    try {
      supplier = await createSupplierResilient(emitente, userId, nfSuffix)
    } catch (e) {
      logs.push({
        name: nome || doc || 'Fornecedor',
        status: 'error',
        details: `Fornecedor não criado: ${describeImportErrorFull(e)}`,
      })
    }
  }

  // 3) Produtos: atualiza estoque/custo do existente ou cria novo.
  let processedItemsCount = 0
  for (const prod of parsedData.produtos) {
    try {
      const qCom = sanitizeNumberField(prod.qCom, 0)
      const vUnCom = sanitizeNumberField(prod.vUnCom, 0)
      const safeSku = esc(prod.cProd)
      const safeName = esc(prod.xProd)
      let product: any = null
      try {
        const pRecords = await pb.collection('products').getList(1, 1, {
          filter: withCompanyFilter(
            `(sku = '${safeSku}' || name = '${safeName}') && user_id = '${esc(userId)}'`,
          ),
        })
        const prodRows = rowsOf(pRecords)
        if (prodRows.length > 0) product = prodRows[0]
      } catch {
        // lookup falhou — segue para o create
      }

      if (product) {
        const currentStock = sanitizeNumberField(product.stock, 0)
        const currentCost = sanitizeNumberField(product.cost_price, 0)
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
        details: describeImportErrorFull(e),
      })
    }
  }

  // 4) Contas a pagar: uma por parcela da cobrança (categoria escolhida).
  let financialsCreated = 0
  for (const dup of parcelas) {
    try {
      await pb.collection('accounts_payable').create(
        withCompany({
          user_id: userId,
          ...(supplier ? { supplier_id: supplier.id } : {}),
          description: `NF ${nfSuffix} - Parc ${dup.nDup || '001'}`,
          amount: sanitizeNumberField(dup.vDup, 0) || sanitizeNumberField(parsedData.totalNF, 0),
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
        details: describeImportErrorFull(e),
      })
    }
  }

  return {
    logs,
    processedItems: processedItemsCount,
    financialsCreated,
    totalNF: sanitizeNumberField(parsedData.totalNF, 0),
    supplierOk: !!supplier,
    completedFromPartial,
  }
}

/** ISO válido ou fallback (datas vazias/malformadas do XML não podem quebrar). */
function isoDateOf(raw: string, fallbackIso: string): string {
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? fallbackIso : d.toISOString()
}
