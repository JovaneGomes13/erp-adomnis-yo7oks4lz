/**
 * Self-test do parser OFX com fixture no layout do Nubank (SGML 1.02, UTF-8,
 * DTPOSTED com [-3:BRT], MEMO com entities, FITID com sufixo ":reversal").
 * Rodar: pnpm dlx tsx src/lib/ofx-parser.selftest.ts
 */
import { parseOfx, ofxDedupeId } from './ofx-parser'

const FIXTURE = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
SECURITY:NONE
ENCODING:UTF-8
CHARSET:NONE

<OFX>
<BANKMSGSRSV1><STMTTRNRS><STMTRS>
<CURDEF>BRL</CURDEF>
<BANKACCTFROM><BANKID>0260</BANKID><BRANCHID>1</BRANCHID><ACCTID>67443215-9</ACCTID><ACCTTYPE>CHECKING</ACCTTYPE></BANKACCTFROM>
<BANKTRANLIST>
<STMTTRN>
<TRNTYPE>DEBIT</TRNTYPE>
<DTPOSTED>20260105000000[-3:BRT]</DTPOSTED>
<TRNAMT>-100.00</TRNAMT>
<FITID>695bdba9-c0c5-4338-a6f3-1bdbe9de6850</FITID>
<MEMO>Compra no débito - PostoPassare</MEMO>
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT</TRNTYPE>
<DTPOSTED>20260108000000[-3:BRT]</DTPOSTED>
<TRNAMT>-60.00</TRNAMT>
<FITID>695fec02-2cdc-43b9-a090-e439a4084319</FITID>
<MEMO>Transferência enviada pelo Pix - E &amp;amp; A CERTIFICADORA LTDA</MEMO>
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT</TRNTYPE>
<DTPOSTED>20260312000000[-3:BRT]</DTPOSTED>
<TRNAMT>445.00</TRNAMT>
<FITID>69b2c5d4-ebee-4f02-952f-197a004d7309</FITID>
<MEMO>Valor adicionado na conta por cartão de crédito</MEMO>
</STMTTRN>
<STMTTRN>
<TRNTYPE>DEBIT</TRNTYPE>
<DTPOSTED>20260312000000[-3:BRT]</DTPOSTED>
<TRNAMT>-445.00</TRNAMT>
<FITID>69b2c5d4-ebee-4f02-952f-197a004d7309:reversal</FITID>
<MEMO>Transferência enviada pelo Pix</MEMO>
</STMTTRN>
</BANKTRANLIST>
<LEDGERBAL><BALAMT>1831.54</BALAMT><DTASOF>20261124000000[-3:BRT]</DTASOF></LEDGERBAL>
</STMTRS></STMTTRNRS></BANKMSGSRSV1>
</OFX>`

let failures = 0
const check = (label: string, cond: boolean) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${label}`)
  if (!cond) failures++
}

const stmt = parseOfx(FIXTURE)

check('4 transações STMTTRN lidas', stmt.transactions.length === 4)
check(
  'DTPOSTED com timezone [-3:BRT] → 2026-01-05',
  stmt.transactions[0].date.startsWith('2026-01-05'),
)
check(
  'DEBIT -100 → Saída de 100.00',
  stmt.transactions[0].type === 'Saída' && stmt.transactions[0].amount === 100,
)
check(
  'MEMO com &amp;amp; decodificado para "&"',
  stmt.transactions[1].description.includes('E & A CERTIFICADORA'),
)
check('MEMO acentuado preservado', stmt.transactions[0].description.includes('débito'))
check(
  'par :reversal entra duas vezes (FITID completos distintos)',
  stmt.transactions[2].ofxId !== stmt.transactions[3].ofxId,
)
check(
  'par :reversal se anula (+445/-445)',
  stmt.transactions[2].signedAmount + stmt.transactions[3].signedAmount === 0,
)
check('LEDGERBAL 1831.54 lido', stmt.ledgerBalance === 1831.54)
check('DTASOF → 2026-11-24', stmt.ledgerBalanceDate?.startsWith('2026-11-24'))
check(
  'ofxDedupeId distingue o par',
  ofxDedupeId('abc:reversal') === 'abc' && ofxDedupeId('abc') === 'abc',
)
check(
  'ofxDedupeId preserva sufixos que não são :reversal',
  ofxDedupeId('abc:other') === 'abc:other',
)

// Soma líquida do fixture (dedupe por ofx_id não pode descartar o par :reversal)
const net = stmt.transactions.reduce((acc, t) => acc + t.signedAmount, 0)
check('líquido do fixture = -260.00 (-100 - 60 + 445 - 445)', net === -260)

if (failures > 0) {
  console.error(`\n${failures} verificação(ões) falharam`)
  process.exit(1)
}
console.log('\nTodas as verificações passaram.')
