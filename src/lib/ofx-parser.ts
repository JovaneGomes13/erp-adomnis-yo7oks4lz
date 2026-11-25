/**
 * Parser de OFX SGML 1.0.x (bancos brasileiros: Nubank, Itaú, Bradesco, …).
 *
 * O OFX bancário é SGML, não XML: tags podem aparecer em qualquer caixa, o
 * corpo vem depois do header em texto puro e não há declaração XML, então o
 * DOMParser não serve. Lemos por blocos <STMTTRN>.
 *
 * Suportado:
 * - OFX SGML VERSION 102, ENCODING UTF-8 (e também XML OFX 2.x, por segurança);
 * - DTPOSTED com timezone [-3:BRT] (só a data é usada, ao meio-dia UTC para
 *   evitar deslocamento de fuso na exibição);
 * - MEMO com HTML entities (&amp;amp;) e acentuação;
 * - TRNTYPE CREDIT/DEBIT com TRNAMT assinado;
 * - FITID com sufixo ":reversal" (Nubank usa quando duas transações do mesmo
 *   dia compartilham o FITID base — ambas devem entrar);
 * - Saldo final do extrato (LEDGERBAL/BALAMT + DTASOF).
 */

export interface ParsedOfxTransaction {
  /** FITID completo do arquivo (inclui sufixo ":reversal" quando houver) */
  ofxId: string
  /** Data do lançamento (DTPOSTED), ISO com hora 12:00 UTC */
  date: string
  /** Valor com sinal: positivo = entrada (CREDIT), negativo = saída (DEBIT) */
  signedAmount: number
  /** |TRNAMT|, como o schema de bank_transactions espera */
  amount: number
  /** Entrada | Saída */
  type: 'Entrada' | 'Saída'
  /** MEMO decodificado (HTML entities resolvidos) */
  description: string
}

export interface ParsedOfxStatement {
  transactions: ParsedOfxTransaction[]
  /** Saldo final do extrato (LEDGERBAL/BALAMT), quando presente */
  ledgerBalance: number | null
  /** Data do saldo final (LEDGERBAL/DTASOF), ISO, quando presente */
  ledgerBalanceDate: string | null
}

/** Decodifica HTML entities comuns usadas em MEMO/NAME de OFX. */
export function decodeOfxEntities(s: string): string {
  if (!s.includes('&')) return s
  const named: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
  }
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-zA-Z][a-zA-Z0-9]*);/g, (full, name: string) => named[name.toLowerCase()] ?? full)
}

/** Corpo do OFX (tudo após o header em texto puro). */
function ofxBody(raw: string): string {
  const lower = raw.toLowerCase()
  const bodyTag = lower.indexOf('<ofx>')
  if (bodyTag >= 0) return raw.slice(bodyTag)
  // Sem <OFX>: descarta o header (linhas "CHAVE:VALOR" até a primeira linha vazia)
  const firstLt = raw.indexOf('<')
  return firstLt >= 0 ? raw.slice(firstLt) : raw
}

function tagValue(block: string, tag: string): string | null {
  const m = new RegExp(`<${tag}>([^<]*)`, 'i').exec(block)
  return m ? m[1].trim() : null
}

/** "20260105" | "20260105000000[-3:BRT]" → ISO meio-dia UTC (data estável). */
export function parseOfxDate(value: string): string {
  const digits = value.slice(0, 8)
  if (!/^\d{8}$/.test(digits)) return new Date().toISOString()
  return new Date(
    `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}T12:00:00Z`,
  ).toISOString()
}

/**
 * Extrai o id de dedupe de uma transação. O padrão do projeto é gravar o
 * FITID em ofx_id (índice único), mas bancos reutilizam o FITID base com o
 * sufixo ":reversal" para transações distintas do mesmo dia — então a
 * normalização remove APENAS esse sufixo para não gerar ids vazios/iguais,
 * mantendo qualquer outro sufixo distinguível.
 */
export function ofxDedupeId(fitid: string): string {
  const id = fitid.trim()
  return id.toLowerCase().endsWith(':reversal') ? id.slice(0, -':reversal'.length) : id
}

export function parseOfx(raw: string): ParsedOfxStatement {
  const body = ofxBody(raw)

  const transactions: ParsedOfxTransaction[] = []
  const stmtTrnRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi
  let match: RegExpExecArray | null
  while ((match = stmtTrnRegex.exec(body)) !== null) {
    const block = match[1]

    const amtRaw = tagValue(block, 'TRNAMT')
    const fitid = tagValue(block, 'FITID') ?? ''
    if (!amtRaw) continue
    const signed = parseFloat(amtRaw.replace(',', '.'))
    if (!Number.isFinite(signed)) continue

    const dateRaw = tagValue(block, 'DTPOSTED') ?? ''
    const memo = decodeOfxEntities(tagValue(block, 'MEMO') ?? tagValue(block, 'NAME') ?? '')
    transactions.push({
      ofxId: fitid || `${parseOfxDate(dateRaw)}|${signed}|${memo}`,
      date: parseOfxDate(dateRaw),
      signedAmount: signed,
      amount: Math.abs(signed),
      type: signed < 0 ? 'Saída' : 'Entrada',
      description: memo || 'Transação bancária',
    })
  }

  let ledgerBalance: number | null = null
  let ledgerBalanceDate: string | null = null
  const ledgerBlock = /<LEDGERBAL>([\s\S]*?)<\/LEDGERBAL>/i.exec(body)
  if (ledgerBlock) {
    const bal = tagValue(ledgerBlock[1], 'BALAMT')
    if (bal) {
      const v = parseFloat(bal.replace(',', '.'))
      if (Number.isFinite(v)) ledgerBalance = v
    }
    const asOf = tagValue(ledgerBlock[1], 'DTASOF')
    if (asOf) ledgerBalanceDate = parseOfxDate(asOf)
  }

  return { transactions, ledgerBalance, ledgerBalanceDate }
}

/** Extrai o saldo final de um OFX já lido como texto (atalho para a UI). */
export function ofxLedgerBalance(raw: string): { balance: number | null; date: string | null } {
  const { ledgerBalance, ledgerBalanceDate } = parseOfx(raw)
  return { balance: ledgerBalance, date: ledgerBalanceDate }
}
