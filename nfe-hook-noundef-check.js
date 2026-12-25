/* Varredura estática no-undef do hook da NFe (classe ReferenceError
 * "X is not defined" — 5 bugs da mesma classe entre 0.0.321 e 0.0.326,
 * sempre variável órfã de edição parcial: soapActionSemAspas, traceSeq/
 * tracePaths, logDesfechoCurlDe, traceDump).
 *
 * Roda DENTRO do build do Vite (plugin): o hook .pb.js não passa pelo
 * build do frontend, então esta é a única forma de garantir que a
 * varredura roda em TODO run_qa, em TODO commit, sem acesso a shell.
 *
 * Ferramenta: oxc-parser (mesmo motor de AST do oxlint), com reconstru-
 * ção de escopo léxico própria. Não é heurística de grep: cada leitura
 * de identificador é checada contra as declarações visíveis do escopo.
 * Globais do PocketBase/jsGoia e do JS builtin estão em allowlist.
 *
 * Qualquer ofensor = erro de build (o QA reprova e o commit não sai).
 */
import { parseSync } from 'oxc-parser'
import fs from 'node:fs'
import path from 'node:path'

const HOOK = 'pocketbase/hooks/nfe_transmit_route.pb.js'

// ---------- allowlist de globais (PocketBase/jsGoia + JS builtin) ----------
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
  'AggregateError',
  'URL',
  'TextEncoder',
  'TextDecoder',
  'atob',
  'btoa',
  'structuredClone',
])

// ---------- reconstrução de escopo ----------
function scopeKey(node) {
  return node
}

function buildScopes(program) {
  const parent = new Map()
  const walk = (node, pa) => {
    if (!node || typeof node !== 'object') return
    parent.set(node, pa)
    for (const k of Object.keys(node)) {
      const v = node[k]
      if (Array.isArray(v)) {
        for (const c of v) if (c && typeof c.type === 'string') walk(c, node)
      } else if (v && typeof v.type === 'string') {
        walk(v, node)
      }
    }
  }
  walk(program, null)

  // declarações por escopo: para cada nó-escopo, o conjunto de nomes que ele
  // introduz no escopo (params, var/let/const do corpo, function/class decl)
  const declared = new Map()
  const declare = (scopeNode, name, kind) => {
    if (!name) return
    if (!declared.has(scopeNode)) declared.set(scopeNode, new Map())
    const m = declared.get(scopeNode)
    if (!m.has(name)) m.set(name, kind)
  }

  const patternNames = (id) => {
    const out = []
    const rec = (n) => {
      if (!n) return
      if (n.type === 'Identifier') out.push(n.name)
      else if (n.type === 'ObjectPattern')
        for (const p of n.properties ?? []) {
          if (p.type === 'RestElement') rec(p.argument)
          else rec(p.value)
        }
      else if (n.type === 'ArrayPattern') for (const e of n.elements ?? []) rec(e)
      else if (n.type === 'AssignmentPattern') rec(n.left)
      else if (n.type === 'RestElement') rec(n.argument)
    }
    rec(id)
    return out
  }

  const FN_TYPES = new Set([
    'Program',
    'FunctionDeclaration',
    'FunctionExpression',
    'ArrowFunctionExpression',
    'StaticBlock',
  ])

  const isScope = (n) =>
    FN_TYPES.has(n.type) ||
    n.type === 'BlockStatement' ||
    n.type === 'ForStatement' ||
    n.type === 'ForInStatement' ||
    n.type === 'ForOfStatement' ||
    n.type === 'SwitchStatement' ||
    n.type === 'CatchClause'

  const enclosingScope = (node) => {
    let cur = parent.get(node)
    while (cur && !isScope(cur)) cur = parent.get(cur)
    return cur
  }

  // 1. var: sobe até o escopo de função mais próximo (ou Program)
  // 2. let/const: o escopo de bloco mais próximo
  // 3. params/catch: o escopo da função/cláusula catch
  // 4. function/class decl: como var (sobe até função) — e como let se estiver
  //    em bloco (spec do ES2015: function decl em bloco é do bloco; Goia usa
  //    V8, que é block-scoped em strict mode — cobre ambos)
  const handleDeclaration = (decl) => {
    if (decl.type === 'VariableDeclaration') {
      for (const d of decl.declarations ?? []) {
        for (const name of patternNames(d.id)) {
          if (decl.kind === 'var') {
            let cur = decl
            while (cur && !FN_TYPES.has(cur.type)) cur = parent.get(cur)
            declare(cur || program, name, 'var')
          } else {
            declare(enclosingScope(decl), name, decl.kind)
          }
        }
      }
    } else if (decl.type === 'FunctionDeclaration' && decl.id) {
      // hoisted até a função mais próxima (como var) E visível no próprio bloco
      let cur = decl
      while (cur && !FN_TYPES.has(cur.type)) cur = parent.get(cur)
      declare(cur || program, decl.id.name, 'function')
      declare(enclosingScope(decl), decl.id.name, 'function')
    } else if (decl.type === 'ClassDeclaration' && decl.id) {
      declare(enclosingScope(decl), decl.id.name, 'class')
    }
  }

  for (const [node] of parent.entries()) {
    if (
      node.type === 'VariableDeclaration' ||
      node.type === 'FunctionDeclaration' ||
      node.type === 'ClassDeclaration'
    ) {
      handleDeclaration(node)
    }
    // params
    if (
      node.type === 'FunctionDeclaration' ||
      node.type === 'FunctionExpression' ||
      node.type === 'ArrowFunctionExpression'
    ) {
      for (const p of node.params ?? []) {
        for (const name of patternNames(p)) declare(node, name, 'param')
      }
      if (node.id) declare(enclosingScope(node), node.id.name, 'function')
    }
    if (node.type === 'CatchClause' && node.param) {
      for (const name of patternNames(node.param)) declare(node, name, 'catch')
    }
  }

  return { parent, declared, enclosingScope, isScope }
}

function lookup(name, fromNode, ctx) {
  let cur = fromNode
  while (cur) {
    const m = ctx.declared.get(cur)
    if (m && m.has(name)) return true
    cur = ctx.parent.get(cur)
  }
  return false
}

const isReadRef = (node, pa) => {
  if (node.type !== 'Identifier') return false
  if (!pa) return false
  if (pa.type === 'MemberExpression' && !pa.computed && pa.property === node) return false
  if (pa.type === 'Property' && !pa.computed && pa.key === node && !pa.shorthand) return false
  if (pa.type === 'PropertyDefinition' && !pa.computed && pa.key === node) return false
  if ((pa.type === 'MethodDefinition' || pa.type === 'Property') && !pa.computed && pa.key === node)
    return false
  if (pa.type === 'VariableDeclarator' && pa.id === node) return false
  if (
    pa.type === 'LabeledStatement' ||
    pa.type === 'BreakStatement' ||
    pa.type === 'ContinueStatement'
  )
    return false
  if (pa.type === 'Property' && pa.shorthand && pa.value === node) return true
  return true
}

export function nfeHookNoUndefCheckPlugin() {
  return {
    name: 'nfe-hook-noundef-check',
    enforce: 'post',
    buildStart() {
      const hookPath = path.resolve(process.cwd(), HOOK)
      let source
      try {
        source = fs.readFileSync(hookPath, 'utf8')
      } catch {
        // hook ausente: nada a verificar (roda em projeto sem NFe)
        return
      }
      const parsed = parseSync(hookPath, source, { astType: 'js', sourceType: 'script' })
      if (parsed.errors && parsed.errors.length > 0) {
        this.error('SINTAXE inválida em ' + HOOK + ': ' + parsed.errors[0].message)
        return
      }
      const ctx = buildScopes(parsed.program)
      const lineOf = (start) => source.slice(0, start).split('\n').length
      const offenders = []
      const seen = new Set()
      for (const [node, pa] of ctx.parent.entries()) {
        if (!isReadRef(node, pa)) continue
        const name = node.name
        if (POCKETBASE_GLOBALS.has(name) || JS_GLOBALS.has(name)) continue
        const scopeNode = ctx.enclosingScope(node)
        if (lookup(name, scopeNode, ctx)) continue
        // "typeof X" e atribuições a globais implícitos não são leitura
        const key = name + '@' + node.start
        if (seen.has(key)) continue
        seen.add(key)
        offenders.push({ name, line: lineOf(node.start) })
      }
      if (offenders.length > 0) {
        const byName = new Map()
        for (const o of offenders) {
          if (!byName.has(o.name)) byName.set(o.name, [])
          byName.get(o.name).push(o.line)
        }
        const lines = [
          'NO-UNDEF em ' +
            HOOK +
            ' — ' +
            offenders.length +
            ' leitura(s) de identificador não declarado:',
        ]
        for (const [name, lns] of byName) {
          lines.push('  - ' + name + ' (' + lns.length + 'x) → linhas ' + lns.join(', '))
        }
        this.error(lines.join('\n'))
      } else {
        console.log('[nfe-hook-noundef-check] OK — nenhuma variável não declarada em ' + HOOK)
      }
    },
  }
}
