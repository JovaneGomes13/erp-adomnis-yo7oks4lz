/* Varredura estática no-undef sobre o hook da NFe (classe ReferenceError
 * "X is not defined" — bugs recorrentes 0.0.323–0.0.327 de edição parcial).
 *
 * Estratégia: parser oficial do projeto (@oxc-parser, o mesmo motor do
 * oxlint, sem AST de template) sobre o arquivo INTEIRO — coleta TODAS as
 * referências de identificador e TODAS as declarações (var/let/const,
 * function, params, catch, class) com o escopo léxico reconstruído por
 * pai/filhos, e reporta cada leitura de identificador sem declaração
 * visível no arquivo. Globais do PocketBase/jsGoja são allowlist.
 *
 * Uso: node scripts/nfe-hook-noundef-check.mjs  (exit 1 se achar órfão)
 */
import { parseSync } from 'oxc-parser'
import fs from 'node:fs'
import path from 'node:path'

const hookPath = path.resolve('pocketbase/hooks/nfe_transmit_route.pb.js')
const source = fs.readFileSync(hookPath, 'utf8')

const parsed = parseSync(hookPath, source, { astType: 'js', range: true })
if (parsed.errors && parsed.errors.length > 0) {
  console.error('ERROS DE SINTAXE no hook:')
  for (const e of parsed.errors) console.error(' -', e.message)
  process.exit(1)
}
const ast = parsed.program

// ---------- util ----------
const lineOf = (start) => source.slice(0, start).split('\n').length
const kindOf = (node) => (node && typeof node.type === 'string' ? node.type : '?')

// Percurso: para cada nó, guardamos o PAI (e avós quando úteis). Nada de
// estruturas fora do AST oficial.
const parent = new Map()
const walk = (node, pa) => {
  if (!node || typeof node !== 'object') return
  parent.set(node, pa)
  for (const k of Object.keys(node)) {
    if (k === 'parent') continue
    const v = node[k]
    if (Array.isArray(v)) {
      for (const c of v) if (c && typeof c.type === 'string') walk(c, node)
    } else if (v && typeof v.type === 'string') {
      walk(v, node)
    }
  }
}
walk(ast, null)

const ancestorsOf = (node) => {
  const out = []
  let cur = parent.get(node)
  while (cur) {
    out.push(cur)
    cur = parent.get(cur)
  }
  return out
}

// Nós "usados como valor": MemberExpression.property quando !computed, Label,
// Property.key quando !computed e ExportSpecifier/ImportSpecifier não confundem
const isReadRef = (node, pa) => {
  if (node.type !== 'Identifier') return false
  if (!pa) return false
  if (pa.type === 'MemberExpression' && !pa.computed && pa.property === node) return false
  if (pa.type === 'Property' && !pa.computed && pa.key === node && !pa.shorthand) return false
  if (pa.type === 'VariableDeclarator' && pa.id === node) return false
  if (
    pa.type === 'LabeledStatement' ||
    pa.type === 'BreakStatement' ||
    pa.type === 'ContinueStatement'
  )
    return false
  if (
    (pa.type === 'PropertyDefinition' || pa.type === 'MethodDefinition') &&
    !pa.computed &&
    pa.key === node
  )
    return false
  return true
}

// Declarações que introduzem nomes visíveis a partir de um escopo
const collectDeclared = (node, set) => {
  if (!node) return
  switch (node.type) {
    case 'Program':
    case 'BlockStatement':
    case 'StaticBlock':
    case 'SwitchCase': {
      for (const st of node.body ?? []) collectDeclared(st, set)
      if (Array.isArray(node.consequent)) for (const st of node.consequent) collectDeclared(st, set)
      break
    }
    case 'SwitchStatement':
      for (const c of node.cases ?? []) collectDeclared(c, set)
      break
    case 'VariableDeclaration':
      for (const d of node.declarations ?? []) {
        const names = patternNames(d.id)
        for (const n of names) set.push({ name: n, kind: node.kind })
      }
      break
    case 'FunctionDeclaration':
    case 'ClassDeclaration':
      if (node.id) set.push({ name: node.id.name, kind: node.type })
      break
    case 'ImportDeclaration':
      for (const sp of node.specifiers ?? []) set.push({ name: sp.local?.name, kind: 'import' })
      break
    case 'ExportNamedDeclaration':
      if (node.declaration) collectDeclared(node.declaration, set)
      break
  }
}

function patternNames(id) {
  const out = []
  const rec = (n) => {
    if (!n) return
    if (n.type === 'Identifier') out.push(n.name)
    else if (n.type === 'ObjectPattern')
      for (const p of n.properties ?? []) rec(p.value ?? p.argument ?? p)
    else if (n.type === 'ArrayPattern') for (const e of n.elements ?? []) rec(e)
    else if (n.type === 'AssignmentPattern') rec(n.left)
    else if (n.type === 'RestElement') rec(n.argument)
  }
  rec(id)
  return out
}

// O nome é declarado em algum ancestor scope (ou no próprio nó/pai imediato)?
const DECL_TYPES = new Set([
  'Program',
  'BlockStatement',
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'StaticBlock',
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'SwitchStatement',
  'CatchClause',
])

const isDeclared = (name, node) => {
  // sobe pela cadeia de ancestrais: cada "bloco/função" que tem corpo lista
  // as declarações diretas do próprio bloco
  let cur = node
  while (cur) {
    const pa = parent.get(cur)
    // parâmetros de função mais próxima: se o PAI do escopo-função tem o
    // nome como param, vale — tratamos via escopo do corpo (params estão
    // na lista de filhos da função; checamos na própria função)
    if (DECL_TYPES.has(kindOf(cur))) {
      const fnSelf =
        cur.type === 'FunctionDeclaration' ||
        cur.type === 'FunctionExpression' ||
        cur.type === 'ArrowFunctionExpression'
      if (fnSelf) {
        for (const p of cur.params ?? []) {
          for (const n of patternNames(p)) if (n === name) return true
        }
        if (cur.type === 'CatchClause' && cur.param) {
          for (const n of patternNames(cur.param)) if (n === name) return true
        }
      }
    }
    if (cur.type === 'CatchClause' && cur.param) {
      for (const n of patternNames(cur.param)) if (n === name) return true
    }
    if (
      (cur.type === 'FunctionDeclaration' ||
        cur.type === 'FunctionExpression' ||
        cur.type === 'ArrowFunctionExpression') &&
      cur.id &&
      cur.id.name === name
    )
      return true
    if (
      (cur.type === 'FunctionExpression' || cur.type === 'ArrowFunctionExpression') &&
      parent.get(cur)?.type === 'VariableDeclarator' &&
      parent.get(cur).id?.name === name
    )
      return true
    if (
      cur.type === 'BlockStatement' ||
      cur.type === 'Program' ||
      cur.type === 'StaticBlock' ||
      cur.type === 'SwitchCase'
    ) {
      for (const st of cur.body ?? []) {
        collectDeclared(st, [])
        const tmp = []
        if (st.type === 'VariableDeclaration') {
          for (const n of patternNames(st.id ?? st.declarations?.[0]?.id))
            if (n === name) return true
        }
        if (st.type === 'FunctionDeclaration' && st.id?.name === name) return true
        if (st.type === 'ClassDeclaration' && st.id?.name === name) return true
        if (tmp.length && tmp.some((t) => t.name === name)) return true
      }
      // var dentro de for/switch diretos do bloco
      const walkDirect = (n, depth) => {
        if (!n || typeof n !== 'object' || depth > 6) return false
        if (Array.isArray(n)) {
          for (const c of n) if (walkDirect(c, depth + 1)) return true
          return false
        }
        if (typeof n.type !== 'string') return false
        if (
          n.type === 'FunctionDeclaration' ||
          n.type === 'FunctionExpression' ||
          n.type === 'ArrowFunctionExpression'
        )
          return false
        if (n.type === 'VariableDeclaration' && n.kind === 'var') {
          for (const d of n.declarations ?? []) {
            for (const nm of patternNames(d.id)) if (nm === name) return true
          }
        }
        for (const k of Object.keys(n)) {
          if (k === 'parent') continue
          const v = n[k]
          if (Array.isArray(v)) {
            for (const c of v) if (walkDirect(c, depth + 1)) return true
          } else if (v && typeof v.type === 'string') {
            if (walkDirect(v, depth + 1)) return true
          }
        }
        return false
      }
      if (cur.type === 'BlockStatement') {
        // var dentro de for embutido no bloco (sem bloco próprio)
        for (const st of cur.body ?? []) {
          if (
            st.type === 'ForStatement' ||
            st.type === 'ForInStatement' ||
            st.type === 'ForOfStatement'
          ) {
            if (st.init && walkDirect(st.init, 0)) return true
          }
          if (st.type === 'SwitchStatement') {
            for (const c of st.cases ?? []) {
              for (const cs of c.consequent ?? []) {
                if (cs.type === 'VariableDeclaration' && cs.kind === 'var') {
                  for (const d of cs.declarations ?? []) {
                    for (const nm of patternNames(d.id)) if (nm === name) return true
                  }
                }
              }
            }
          }
        }
      }
    }
    cur = pa
  }
  return false
}

// ---------- allowlist de globais ----------
const POCKETBASE_GLOBALS = new Set([
  '$os',
  '$http',
  '$app',
  '$security',
  '$filesystem',
  '$filepath',
  '$db',
  '$builders',
  '$mails',
  '$search',
  '$forms',
  '$logs',
  '$cronAdd',
  '$cronJob',
  '$routerAdd',
  '$routerUse',
  'routerAdd',
  'routerUse',
  'cronAdd',
  'cronJob',
  'hooks',
  'recordHooks',
  'load',
  'require',
  'e',
])
const JS_GLOBALS = new Set([
  'console',
  'JSON',
  'Math',
  'Object',
  'Array',
  'String',
  'Number',
  'Boolean',
  'Date',
  'RegExp',
  'Error',
  'TypeError',
  'RangeError',
  'SyntaxError',
  'EvalError',
  'URIError',
  'Promise',
  'Map',
  'Set',
  'WeakMap',
  'WeakSet',
  'Symbol',
  'BigInt',
  'Proxy',
  'Reflect',
  'Intl',
  'parseInt',
  'parseFloat',
  'isNaN',
  'isFinite',
  'encodeURIComponent',
  'decodeURIComponent',
  'encodeURI',
  'decodeURI',
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'queueMicrotask',
  'globalThis',
  'undefined',
  'NaN',
  'Infinity',
  'Function',
  'EvalError',
  'AggregateError',
  'URL',
  'TextEncoder',
  'TextDecoder',
  'atob',
  'btoa',
  'structuredClone',
])

// ---------- varredura ----------
const offenders = []
const seen = new Set()
for (const [node, pa] of parent.entries()) {
  if (!isReadRef(node, pa)) continue
  const name = node.name
  if (POCKETBASE_GLOBALS.has(name) || JS_GLOBALS.has(name)) continue
  if (isDeclared(name, node)) continue
  const key = name + ':' + node.start
  if (seen.has(key)) continue
  seen.add(key)
  offenders.push({
    name,
    line: lineOf(node.start),
    snippet: source.slice(node.start, Math.min(node.start + 60, node.end)),
  })
}

// agrupar por nome para o relatório
const byName = new Map()
for (const o of offenders) {
  if (!byName.has(o.name)) byName.set(o.name, [])
  byName.get(o.name).push(o)
}

if (offenders.length > 0) {
  console.error(
    'NO-UNDEF: ' + offenders.length + ' leitura(s) de identificador não declarado no hook:',
  )
  for (const [name, list] of byName) {
    console.error(
      '  - ' + name + ' (' + list.length + 'x) → linhas ' + list.map((o) => o.line).join(', '),
    )
  }
  process.exit(1)
}
console.log('NO-UNDEF: OK — nenhuma leitura de identificador não declarado em ' + hookPath)
