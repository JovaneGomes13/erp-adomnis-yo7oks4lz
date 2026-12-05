import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Check, Copy } from 'lucide-react'
import { ClientResponseError } from 'pocketbase'
import { Button } from '@/components/ui/button'

/**
 * Painel PERSISTENTE de erro de salvar (produto/serviço): mostra a resposta
 * completa do PocketBase — campos reprovados (campo → mensagem do servidor) e
 * o JSON cru — em texto selecionável com botão "Copiar". Substitui o toast
 * "Erro", que desaparecia em segundos sem dizer qual campo reprovou.
 */

export type SaveFieldError = { field: string; code?: string; message: string }

export type SaveErrorDetail = {
  status: number
  url: string
  message: string
  fields: SaveFieldError[]
  raw: string
}

const safeJson = (value: unknown): string => {
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

/**
 * Extrai o detalhe da validação do PocketBase: err.response.data é
 * { campo: { code, message } }. Qualquer outro formato cai num resumo simples
 * sem lançar (padrão anti-crash do ERP).
 */
export function describeSaveError(error: unknown): SaveErrorDetail {
  if (error instanceof ClientResponseError) {
    const response: any = (error as any).response ?? {}
    const data: any = response.data
    const fields: SaveFieldError[] = []
    if (data && typeof data === 'object') {
      for (const [field, detail] of Object.entries(data)) {
        if (detail && typeof detail === 'object') {
          const d = detail as { code?: unknown; message?: unknown }
          if (d.message !== undefined && d.message !== null && String(d.message).length > 0) {
            fields.push({
              field,
              code: typeof d.code === 'string' ? d.code : undefined,
              message: String(d.message),
            })
          }
        }
      }
    }
    return {
      status: Number(error.status) || 0,
      url: String(response.url ?? (error as any).url ?? ''),
      message: error.message || 'Erro desconhecido',
      fields,
      raw: safeJson(response.data ? { ...response, data } : response || error.message),
    }
  }
  const message = error instanceof Error ? error.message : String(error ?? 'Erro desconhecido')
  return { status: 0, url: '', message, fields: [], raw: message }
}

/** Texto completo e copiável do erro (lista "campo: mensagem" + JSON cru). */
export function formatSaveError(detail: SaveErrorDetail): string {
  const lines: string[] = []
  lines.push(`Falha ao salvar (HTTP ${detail.status || '?'}): ${detail.message}`)
  if (detail.fields.length > 0) {
    lines.push('')
    lines.push('Campos reprovados pelo servidor:')
    for (const f of detail.fields) {
      lines.push(`- ${f.field}${f.code ? ` [${f.code}]` : ''}: ${f.message}`)
    }
  }
  if (detail.url) {
    lines.push('')
    lines.push(`Requisição: ${detail.url}`)
  }
  lines.push('')
  lines.push('Resposta completa do servidor:')
  lines.push(detail.raw)
  return lines.join('\n')
}

/** Copia para a área de transferência com fallback (contextos não seguros). */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* cai para o fallback abaixo */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export function SaveErrorPanel({
  error,
  title = 'Falha ao salvar',
}: {
  error: unknown
  title?: string
}) {
  const text = formatSaveError(describeSaveError(error))
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const handleCopy = async () => {
    const ok = await copyText(text)
    if (timerRef.current) clearTimeout(timerRef.current)
    setCopied(ok)
    timerRef.current = setTimeout(() => setCopied(false), 2500)
  }

  return (
    <div
      role="alert"
      aria-label={title}
      className="rounded-lg border border-rose-300 bg-rose-50 p-4 space-y-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span className="text-sm font-semibold text-rose-800">
            {title} — veja o campo reprovado abaixo
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopy}
          aria-label="Copiar detalhes do erro"
          className="shrink-0 h-8 border-rose-300 text-rose-700 hover:bg-rose-100"
        >
          {copied ? (
            <>
              <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Copiado
            </>
          ) : (
            <>
              <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Copiar
            </>
          )}
        </Button>
      </div>
      <pre className="select-all whitespace-pre-wrap break-words rounded-md border border-rose-200 bg-white p-3 text-xs leading-relaxed text-rose-900 font-mono max-h-64 overflow-y-auto">
        {text}
      </pre>
      {!navigator?.clipboard && (
        <p className="text-xs text-rose-700">Selecione o texto acima para copiar manualmente.</p>
      )}
    </div>
  )
}
