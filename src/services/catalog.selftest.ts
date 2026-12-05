// Selftest standalone: dados fiscais de SERVIÇO em products (parseIssCities/
// safeServicoFiscal — robustez a null/undefined/objeto parcial). Rodável via
// node sem build extra:
//   node --experimental-strip-types src/services/catalog.selftest.ts
// (ou com qualquer loader TS: tsx/ts-node). Imports RELATIVOS — sem '@/',
// para rodar fora do Vite. NOTA: catalog.ts importa o client do PocketBase e
// lib/company — ambos avaliam pb.authStore no import; o node moderno executa
// isso sem problema (sem chamada de rede no import).

import {
  emptyServicoFiscal,
  fiscalFieldsOfService,
  parseIssCities,
  safeServicoFiscal,
} from './catalog'

let failures = 0
function check(name: string, cond: boolean, extra?: string) {
  if (cond) {
    console.log(`ok - ${name}`)
  } else {
    failures++
    console.error(`FALHOU - ${name}${extra ? ` (${extra})` : ''}`)
  }
}

// ---------- 1. parseIssCities: entradas degeneradas ----------

check('parseIssCities(undefined) → []', JSON.stringify(parseIssCities(undefined)) === '[]')
check('parseIssCities(null) → []', JSON.stringify(parseIssCities(null)) === '[]')
check('parseIssCities("") → []', JSON.stringify(parseIssCities('')) === '[]')
check('parseIssCities(123) → []', JSON.stringify(parseIssCities(123 as any)) === '[]')

const cidadeOk = { city: 'Fortaleza', rate: 5, retained: false, responsible: 'Prestador' }
const lista = parseIssCities(JSON.stringify([cidadeOk]))
check(
  'parseIssCities(JSON de lista) → 1 cidade',
  lista.length === 1 && lista[0].city === 'Fortaleza' && lista[0].rate === 5,
  JSON.stringify(lista),
)

const listaParcial = parseIssCities(JSON.stringify([cidadeOk, { foo: 'bar' }, null, 'lixo']))
check(
  'parseIssCities lista com lixo → não lança, mapeia sem crash',
  listaParcial.length === 4 && listaParcial[1].city === '' && listaParcial[3].city === '',
  JSON.stringify(listaParcial),
)

const objeto = parseIssCities({ not: 'an array' })
check('parseIssCities(objeto não-array) → []', Array.isArray(objeto) && objeto.length === 0)

// ---------- 2. safeServicoFiscal: undefined/null/parcial/cru ----------

const vazio = safeServicoFiscal(undefined)
check(
  'safeServicoFiscal(undefined) → estrutura vazia',
  vazio.iss_cities.length === 0 && vazio.cnae === '' && typeof vazio.use_company_cnae === 'boolean',
  JSON.stringify(vazio),
)

const nulo = safeServicoFiscal(null)
check('safeServicoFiscal(null) → estrutura vazia', nulo.iss_cities.length === 0 && nulo.cnae === '')

const parcial = safeServicoFiscal({ cnae: '6920-6/01' } as any)
check('safeServicoFiscal(parcial) preserva cnae', parcial.cnae === '6920-6/01')
check(
  'safeServicoFiscal(parcial) completa campos ausentes',
  typeof parcial.use_company_cnae === 'boolean' && Array.isArray(parcial.iss_cities),
)

const cru = safeServicoFiscal({
  cnae: '6920-6/01',
  service_code_municipal: '401',
  iss_cities: JSON.stringify([cidadeOk]),
} as any)
check(
  'safeServicoFiscal(cru) preserva código municipal',
  cru.service_code_municipal === '401',
  JSON.stringify(cru),
)
check(
  'safeServicoFiscal(cru) faz parse de iss_cities em string JSON',
  cru.iss_cities.length === 1 && cru.iss_cities[0].city === 'Fortaleza',
  JSON.stringify(cru.iss_cities),
)

const cruTipoErrado = safeServicoFiscal({ iss_cities: { not: 'a string' } } as any)
check(
  'safeServicoFiscal(iss_cities objeto) não lança, devolve []',
  Array.isArray(cruTipoErrado.iss_cities) && cruTipoErrado.iss_cities.length === 0,
)

// ---------- 3. emptyServicoFiscal: base estável ----------

const base = emptyServicoFiscal()
check(
  'emptyServicoFiscal: todos os campos string são ""',
  Object.keys(base).every((k) =>
    k === 'iss_cities' || k === 'use_company_cnae' ? true : base[k as keyof typeof base] === '',
  ),
)
check('emptyServicoFiscal: use_company_cnae booleano', typeof base.use_company_cnae === 'boolean')

// ---------- 4. fiscalFieldsOfService: null-safe ----------

check('fiscalFieldsOfService(undefined) → null', fiscalFieldsOfService(undefined) === null)
check('fiscalFieldsOfService(null) → null', fiscalFieldsOfService(null) === null)
const patchObj = fiscalFieldsOfService({ fiscal: { cnae: '6920-6/01' } } as any)
check(
  'fiscalFieldsOfService({fiscal}) → patch com fiscal_cnae',
  !!patchObj && (patchObj as any).fiscal_cnae === '6920-6/01',
  JSON.stringify(patchObj),
)
const patchCru = fiscalFieldsOfService({ fiscal_cnae: '0111000' } as any)
check(
  'fiscalFieldsOfService(record cru) → patch com fiscal_cnae',
  !!patchCru && (patchCru as any).fiscal_cnae === '0111000',
  JSON.stringify(patchCru),
)
check(
  'fiscalFieldsOfService(sem nada fiscal) → null',
  fiscalFieldsOfService({ name: 'x' } as any) === null,
)

// ---------- resumo ----------
if (failures > 0) {
  console.error(`\n${failures} verificações FALHARAM`)
  process.exit(1)
} else {
  console.log('\nTodos os checks passaram')
  process.exit(0)
}
