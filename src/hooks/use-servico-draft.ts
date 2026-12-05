import { useEffect, useRef, useState } from 'react'
import pb from '@/lib/pocketbase/client'

/**
 * Rascunho do formulário de NOVO SERVIÇO (NovoProdutoModal, isServico) em
 * localStorage — o usuário nunca mais perde o que digitou se a página
 * recarregar ou algo crashar antes de salvar.
 *
 * - Chave por company+user: `servico-draft:{companyId}:{userId}` (nada vaza
 *   entre empresas/usuários no mesmo navegador).
 * - setValues grava com debounce leve (500ms) a cada alteração do form.
 * - read() devolve o objeto salvo para restaurar os campos ao reabrir.
 * - clear() remove a chave após salvar com sucesso (ou o usuário cancelar
 *   explicitamente).
 *
 * Padrão de hook: enabled liga/desliga a escuta (só o modal aberto grava).
 */
export const DRAFT_KEY_PREFIX = 'servico-draft'

export type ServicoDraftValues = Record<string, string>

export const draftKeyOf = (companyId?: string, userId?: string): string =>
  `${DRAFT_KEY_PREFIX}:${companyId || 'sem-empresa'}:${userId || 'sem-usuario'}`

/** Grava { field: value } com debounce (uso interno do hook). */
export function writeDraft(key: string, values: ServicoDraftValues) {
  try {
    localStorage.setItem(key, JSON.stringify(values))
  } catch {
    /* storage cheio/bloqueado — rascunho é best-effort, nunca derruba o form */
  }
}

/** Lê o rascunho salvo (ou null se não houver/storage bloqueado). */
export function readDraft(key: string): ServicoDraftValues | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const out: ServicoDraftValues = {}
    for (const [k, v] of Object.entries(parsed)) out[k] = String(v ?? '')
    return out
  } catch {
    return null
  }
}

/** Remove o rascunho (após salvar com sucesso). */
export function clearDraft(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    /* idem — best-effort */
  }
}

/** Aplica { field: value } nos inputs/selects nomeados do formulário. */
export function restoreDraftIntoDom(form: HTMLFormElement | null, values: ServicoDraftValues) {
  if (!form) return
  for (const [name, value] of Object.entries(values)) {
    const el = form.elements.namedItem(name)
    if (!el || !('value' in el)) continue
    if (el instanceof HTMLInputElement && el.type === 'hidden') continue
    try {
      ;(el as HTMLInputElement).value = value
    } catch {
      /* campo não setável — ignora */
    }
  }
}

type UseServicoDraftOptions = {
  /** Só grava quando o modal de serviço está aberto. */
  enabled: boolean
  /** Debounce de gravação em ms (default 500). */
  debounceMs?: number
  /** Campos a ignorar (não salvar). */
  skip?: string[]
}

/**
 * Escuta o <form> do novo serviço e grava os campos no rascunho com debounce.
 * Retorna { setValues, read, clear } — chamados pelo modal.
 */
export function useServicoDraft({
  enabled,
  debounceMs = 500,
  skip = ['item_kind'],
}: UseServicoDraftOptions = {}) {
  const keyRef = useRef<string>('')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const read = (): ServicoDraftValues | null => (keyRef.current ? readDraft(keyRef.current) : null)

  useEffect(() => {
    if (!enabled) return
    keyRef.current = draftKeyOf(
      pb.authStore.record?.company || undefined,
      pb.authStore.record?.id || undefined,
    )
  }, [enabled])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const collect = (form: HTMLFormElement | null): ServicoDraftValues => {
    const out: ServicoDraftValues = {}
    if (!form) return out
    for (const el of Array.from(form.elements)) {
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) continue
      if (!el.name || skip.includes(el.name)) continue
      if (el instanceof HTMLInputElement && (el.type === 'hidden' || el.disabled)) continue
      out[el.name] = el.value
    }
    return out
  }

  const setValues = (form: HTMLFormElement | null) => {
    if (!enabled || !form) return
    const values = collect(form)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => writeDraft(keyRef.current, values), debounceMs)
  }

  const clear = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    clearDraft(keyRef.current)
  }

  return { setValues, read, clear }
}
