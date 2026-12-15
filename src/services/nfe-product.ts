import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'

/**
 * NFe DE PRODUTO (modelo 55) — FASE 1: geração de XML no ERP (leiaute NFe 4.00)
 * + importação da nota AUTORIZADA de volta (assinatura/transmissão FORA da
 * plataforma — openssl nunca existirá na VM Skip, confirmado pelo suporte).
 * Coleção: nfe_notes (migration 0072).
 */

export interface NfeProductNote {
  id: string
  sale_id: string
  number: string
  series: string
  access_key: string
  status: 'autorizada' | 'cancelada'
  issued_at: string
  total_products: number
  total: number
  items_data: any[]
  dest_data: any
  created: string
  expand?: { sale_id?: any }
}

function normalizeNote(r: any): NfeProductNote {
  let items: any[] = []
  try {
    const raw = r.items_data
    items = Array.isArray(raw) ? raw : typeof raw === 'string' ? JSON.parse(raw) : []
  } catch {
    items = []
  }
  let dest: any = null
  try {
    const raw = r.dest_data
    dest = raw && typeof raw === 'object' ? raw : typeof raw === 'string' ? JSON.parse(raw) : null
  } catch {
    dest = null
  }
  return {
    id: r.id,
    sale_id: r.sale_id || '',
    number: r.number || '',
    series: r.series || '',
    access_key: r.access_key || '',
    status: r.status || 'autorizada',
    issued_at: r.issued_at || '',
    total_products: Number(r.total_products) || 0,
    total: Number(r.total) || 0,
    items_data: items,
    dest_data: dest,
    created: r.created || '',
    expand: r.expand,
  }
}

export async function getNfeProductNotes(saleId?: string): Promise<NfeProductNote[]> {
  const filter = withCompanyFilter(saleId ? `sale_id="${saleId}"` : '')
  const list = await pb.collection('nfe_notes').getList(1, 300, {
    filter,
    sort: '-created',
    expand: 'sale_id',
  })
  // SDK 0.26 devolve array direto do getFullList/getList normalizado no client —
  // mas leitura defensiva cobre respostas antigas em cache/service worker.
  const rows: any[] = Array.isArray(list)
    ? list
    : Array.isArray((list as any)?.items)
      ? (list as any).items
      : []
  return rows.map(normalizeNote)
}

export async function findNfeNoteBySaleId(saleId: string): Promise<NfeProductNote | null> {
  const notes = await getNfeProductNotes(saleId)
  const authorized = notes.find((n) => n.status === 'autorizada')
  return authorized || notes[0] || null
}

export interface NfeProductNoteInput {
  sale_id: string
  number: string
  series: string
  access_key: string
  status: 'autorizada' | 'cancelada'
  issued_at: string
  total_products: number
  total: number
  items_data: any[]
  dest_data: any
  xml_autorizado?: string
}

export async function createNfeProductNote(data: NfeProductNoteInput): Promise<NfeProductNote> {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')
  const record = await pb.collection('nfe_notes').create(withCompany({ ...data, user_id }))
  return normalizeNote(record)
}

export async function deleteNfeProductNote(id: string): Promise<void> {
  await pb.collection('nfe_notes').delete(id)
}

// ---------------------------------------------------------------------------
// GERAÇÃO DO XML (NFe 4.00) — no navegador, a partir da venda + itens +
// produtos fiscalizados (NCM/origem/CSOSN/CST/CFOP) + empresa (emitente).
// O elemento a assinar (infNFe) leva Id explícito "NFe<chave>", mesmo padrão
// do fluxo de DPS já em produção.
// ---------------------------------------------------------------------------

/** Só dígitos — CNPJ/CPF/chave. */
const digitsOf = (v: string | undefined | null) => String(v || '').replace(/\D/g, '')

/** vUnCom/qCom com 4 casas decimais e ponto (leiaute SEFAZ). */
const fmt4 = (n: number) => (Number(n) || 0).toFixed(4)
/** Valores monetários com 2 casas decimais e ponto. */
const fmt2 = (n: number) => (Number(n) || 0).toFixed(2)

/** Escapa texto para XML (UTF-8). */
function esc(v: string | number | undefined | null): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Dígito verificador da chave de acesso NFe (módulo 11, peso 2-9). */
export function nfeAccessKeyDV(key43: string): string {
  const digits = digitsOf(key43)
  if (digits.length !== 43) return ''
  let weight = 2
  let sum = 0
  for (let i = digits.length - 1; i >= 0; i--) {
    sum += Number(digits[i]) * weight
    weight = weight === 9 ? 2 : weight + 1
  }
  const dv = 11 - (sum % 11)
  return String(dv > 9 ? 0 : dv)
}

/**
 * Chave de acesso de 44 dígitos: UF (código IBGE) + AAMM da emissão + CNPJ do
 * emitente + modelo (55) + série + número + tpEmis (1) + cNF aleatório.
 */
export function buildAccessKey(opts: {
  ufCode: string
  yy: string
  mm: string
  cnpj: string
  series: string
  number: string
}): string {
  const cNF = String(Math.floor(Math.random() * 100000000)).padStart(8, '0')
  const base = [
    digitsOf(opts.ufCode).padStart(2, '0'),
    digitsOf(opts.yy).padStart(2, '0'),
    digitsOf(opts.mm).padStart(2, '0'),
    digitsOf(opts.cnpj).padStart(14, '0'),
    '55',
    digitsOf(opts.series).padStart(3, '0'),
    digitsOf(opts.number).padStart(9, '0'),
    '1', // tpEmis = 1 (normal)
    cNF,
  ].join('')
  const dv = nfeAccessKeyDV(base)
  return base + dv
}

export interface NfeProductItem {
  product_id?: string
  description: string
  quantity: number
  unit_price: number
  discount: number
  total_price: number
  product?: {
    name?: string
    code?: string
    ncm?: string
    nfe_origem?: string
    nfe_csosn?: string
    nfe_cst?: string
    nfe_cfop?: string
    unit?: string
  }
}

export interface NfeProductEmitter {
  name: string
  document: string
  state: string
  city: string
  cityCode: string
  neighborhood: string
  street: string
  number: string
  complement: string
  zipCode: string
  phone: string
  email: string
  ie: string
}

export interface NfeProductDest {
  name: string
  document: string
  ie: string
  state: string
  city: string
  cityCode: string
  neighborhood: string
  street: string
  number: string
  complement: string
  zipCode: string
  phone: string
  email: string
}

export interface NfeProductSale {
  number: number
  issueDate: string
  series: string
  natureza: string
  items: NfeProductItem[]
  dest: NfeProductDest
  totalProducts: number
  discount: number
  total: number
  shipping: number
  paymentMethod: string
}

const pad = (n: number, size: number) => String(n).padStart(size, '0')

/** Sem data válida, usa hoje (dhEmi obrigatória). */
function safeDhEmi(dateStr: string): { dhEmi: string; dEmi: string } {
  const d = dateStr ? new Date(dateStr) : new Date()
  const valid = isNaN(d.getTime()) ? new Date() : d
  const iso = valid.toISOString()
  return { dhEmi: iso, dEmi: iso.slice(0, 10).replace(/-/g, '') }
}

/** Código IBGE da UF — só as 27 UFs, fixo (tabela oficial). */
const UF_IBGE: Record<string, string> = {
  AC: '12',
  AL: '27',
  AP: '16',
  AM: '13',
  BA: '29',
  CE: '23',
  DF: '53',
  ES: '32',
  GO: '52',
  MA: '21',
  MT: '51',
  MS: '50',
  MG: '31',
  PA: '15',
  PB: '25',
  PR: '41',
  PE: '26',
  PI: '22',
  RJ: '33',
  RN: '24',
  RS: '43',
  RO: '11',
  RR: '14',
  SC: '42',
  SP: '35',
  SE: '28',
  TO: '17',
}

export function ufCodeOf(uf: string): string {
  return UF_IBGE[String(uf || '').toUpperCase()] || '35' // SP como fallback
}

/**
 * Monta o XML da NFe (modelo 55, leiaute 4.00) a partir da venda de produto.
 * UTF-8, elemento raiz <NFe> com <infNFe Id="NFe<chave>"> explícito.
 */
export function buildNfeProductXml(
  sale: NfeProductSale,
  emitter: NfeProductEmitter,
): { xml: string; accessKey: string } {
  const { dhEmi, dEmi } = safeDhEmi(sale.issueDate)
  const series = digitsOf(sale.series) || '1'
  const nNF = pad(sale.number || 1, 9)
  const cUF = ufCodeOf(emitter.state)
  const chave = buildAccessKey({
    ufCode: cUF,
    yy: dEmi.slice(2, 4),
    mm: dEmi.slice(4, 6),
    cnpj: emitter.document,
    series,
    number: nNF,
  })

  const emitCnpj = digitsOf(emitter.document)
  const isPf = emitCnpj.length === 11
  const destDoc = digitsOf(sale.dest?.document || '')
  const indIeDest = destDoc.length === 14 ? 1 : destDoc.length === 11 ? 2 : 9

  // ---------- itens: prod + imposto (ICMS CSOSN/CST) ----------
  const dets = sale.items.map((it, idx) => {
    const n = idx + 1
    const p = it.product || {}
    const qCom = Number(it.quantity) || 0
    const vUnCom = Number(it.unit_price) || 0
    const vProd = Number(it.total_price) || 0
    const vDesc = Number(it.discount) || 0
    const origem = String(p.nfe_origem ?? '0')
    const csosn = digitsOf(p.nfe_csosn)
    const cst = digitsOf(p.nfe_cst)
    const cfop = digitsOf(p.nfe_cfop) || '5102'

    // Simples Nacional: CSOSN (40/41/500 não destacam; 101/102 etc. idem na
    // fase 1 — a alíquota efetiva é ajuste manual). Sem CSOSN: CST 41 (isenta)
    // como fallback seguro para o XML validar no assinador.
    const icmsBlock = csosn
      ? `<ICMS><ICMSSN${csosn}><orig>${origem}</orig><CSOSN>${csosn}</CSOSN></ICMSSN${csosn}></ICMS>`
      : `<ICMS><ICMS${cst || '41'}><orig>${origem}</orig><CST>${cst || '41'}</CST><modBC>3</modBC><vBC>0.00</vBC><pICMS>0.00</pICMS><vICMS>0.00</vICMS></ICMS${cst || '41'}></ICMS>`

    return `    <det nItem="${n}">
      <prod>
        <cProd>${esc(p.code || pad(n, 6))}</cProd>
        <cEAN>SEM GTIN</cEAN>
        <xProd>${esc(it.description || p.name || 'Item ' + n)}</xProd>
        <NCM>${esc(digitsOf(p.ncm) || '00000000')}</NCM>
        <CFOP>${esc(cfop)}</CFOP>
        <uCom>${esc(p.unit || 'UN')}</uCom>
        <qCom>${fmt4(qCom)}</qCom>
        <vUnCom>${fmt4(vUnCom)}</vUnCom>
        <vProd>${fmt2(vProd)}</vProd>
${vDesc > 0 ? `        <vDesc>${fmt2(vDesc)}</vDesc>\n` : ''}      </prod>
      <imposto>
        <ICMS>${icmsBlock}</ICMS>
        <PIS><PISNT><CST>07</CST></PISNT></PIS>
        <COFINS><COFINSNT><CST>07</CST></COFINSNT></COFINS>
      </imposto>
    </det>`
  })

  const vProd = sale.totalProducts
  const vNF = sale.total
  const vDesc = sale.discount

  const emitIdLine = isPf
    ? `        <CPF>${esc(emitCnpj)}</CPF>`
    : `        <CNPJ>${esc(emitCnpj)}</CNPJ>`
  const destIdLine =
    destDoc.length === 14
      ? `        <CNPJ>${esc(destDoc)}</CNPJ>`
      : destDoc.length === 11
        ? `        <CPF>${esc(destDoc)}</CPF>`
        : ''

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<NFe xmlns="http://www.portalfiscal.inf.br/nfe">
  <infNFe Id="NFe${chave}" versao="4.00">
    <ide>
      <cUF>${cUF}</cUF>
      <cNF>${chave.slice(35, 43)}</cNF>
      <natOp>${esc(sale.natureza || 'VENDA DE MERCADORIA')}</natOp>
      <mod>55</mod>
      <serie>${esc(series)}</serie>
      <nNF>${nNF}</nNF>
      <dhEmi>${esc(dhEmi)}</dhEmi>
      <dEmi>${esc(dEmi)}</dEmi>
      <tpNF>1</tpNF>
      <idDest>${destDoc && ufCodeOf(sale.dest?.state) !== cUF ? '2' : '1'}</idDest>
      <cMunFG>${esc(ufCodeOf(emitter.state))}${esc(emitter.cityCode).slice(-5).padStart(5, '0')}</cMunFG>
      <tpImp>1</tpImp>
      <tpEmis>1</tpEmis>
      <cDV>${chave.slice(-1)}</cDV>
      <tpAmb>2</tpAmb>
      <finNFe>1</finNFe>
      <indFinal>1</indFinal>
      <indPres>1</indPres>
      <procEmi>0</procEmi>
      <verProc>Adomnis ERP</verProc>
    </ide>
    <emit>
${emitIdLine}
      <xNome>${esc(emitter.name)}</xNome>
      <enderEmit>
        <xLgr>${esc(emitter.street)}</xLgr>
        <nro>${esc(emitter.number)}</nro>
        <xCpl>${esc(emitter.complement)}</xCpl>
        <xBairro>${esc(emitter.neighborhood)}</xBairro>
        <cMun>${esc(ufCodeOf(emitter.state))}${esc(emitter.cityCode).slice(-5).padStart(5, '0')}</cMun>
        <xMun>${esc(emitter.city)}</xMun>
        <UF>${esc(emitter.state)}</UF>
        <CEP>${esc(digitsOf(emitter.zipCode))}</CEP>
        <fone>${esc(digitsOf(emitter.phone))}</fone>
      </enderEmit>
      <IE>${esc(digitsOf(emitter.ie))}</IE>
      <CRT>1</CRT>
    </emit>
    <dest>
${destIdLine}
      <xNome>${esc(sale.dest?.name || '')}</xNome>
      <enderDest>
        <xLgr>${esc(sale.dest?.street || '')}</xLgr>
        <nro>${esc(sale.dest?.number || '')}</nro>
        <xCpl>${esc(sale.dest?.complement || '')}</xCpl>
        <xBairro>${esc(sale.dest?.neighborhood || '')}</xBairro>
        <cMun>${esc(ufCodeOf(sale.dest?.state))}${esc(sale.dest?.cityCode || '')
          .slice(-5)
          .padStart(5, '0')}</cMun>
        <xMun>${esc(sale.dest?.city || '')}</xMun>
        <UF>${esc(sale.dest?.state || '')}</UF>
        <CEP>${esc(digitsOf(sale.dest?.zipCode))}</CEP>
        <fone>${esc(digitsOf(sale.dest?.phone))}</fone>
        <indIEDEST>${indIeDest}</indIEDEST>
        <email>${esc(sale.dest?.email || '')}</email>
      </enderDest>
      <indIEDest>${indIeDest}</indIEDest>
    </dest>
${dets.join('\n')}
    <total>
      <ICMSTot>
        <vBC>0.00</vBC>
        <vICMS>0.00</vICMS>
        <vICMSDeson>0.00</vICMSDeson>
        <vFCP>0.00</vFCP>
        <vBCST>0.00</vBCST>
        <vST>0.00</vST>
        <vFCPST>0.00</vFCPST>
        <vFCPSTRet>0.00</vFCPSTRet>
        <vProd>${fmt2(vProd)}</vProd>
        <vFrete>${fmt2(sale.shipping)}</vFrete>
        <vSeg>0.00</vSeg>
        <vDesc>${fmt2(vDesc)}</vDesc>
        <vII>0.00</vII>
        <vIPI>0.00</vIPI>
        <vIPIDevol>0.00</vIPIDevol>
        <vPIS>0.00</vPIS>
        <vCOFINS>0.00</vCOFINS>
        <vOutro>0.00</vOutro>
        <vNF>${fmt2(vNF)}</vNF>
      </ICMSTot>
    </total>
    <transp>
      <modFrete>9</modFrete>
    </transp>
    <pag>
      <detPag>
        <tPag>${esc(sale.paymentMethod || '90')}</tPag>
        <vPag>${fmt2(vNF)}</vPag>
      </detPag>
    </pag>
    <infAdic>
      <infCpl>Documento gerado pelo ERP Adomnis - assinatura digital externa (certificado A1).</infCpl>
    </infAdic>
  </infNFe>
</NFe>`

  return { xml, accessKey: chave }
}
