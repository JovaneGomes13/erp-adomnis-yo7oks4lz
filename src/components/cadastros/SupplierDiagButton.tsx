import { useState } from 'react'
import { Bug } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import pb from '@/lib/pocketbase/client'

/**
 * Diagnóstico TEMPORÁRIO do 400 "Failed to create record." ao criar fornecedor.
 *
 * Faz um fetch autenticado (token do pb.authStore) para a rota server-side
 * /backend/v1/suppliers/diag-create, que valida+submete um create de suppliers
 * com payload mínimo e devolve o erro real serializado (cause + data campo a
 * campo). O usuário clica, copia o JSON e cola na conversa.
 *
 * TEMPORÁRIO: remover assim que a causa do 400 for identificada e corrigida.
 */
export function SupplierDiagButton() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')

  const runDiag = async () => {
    setLoading(true)
    setError('')
    try {
      const token = pb.authStore.token
      const base = (import.meta.env.VITE_POCKETBASE_URL || '').replace(/\/$/, '')
      const resp = await fetch(`${base}/backend/v1/suppliers/diag-create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: token } : {}),
        },
        body: JSON.stringify({ document: 'DIAG123456', name: 'DIAG Fornecedor Teste' }),
      })
      const text = await resp.text()
      let pretty = text
      try {
        pretty = JSON.stringify(JSON.parse(text), null, 2)
      } catch {
        // resposta não-JSON: mostra o texto cru
      }
      setResult(`HTTP ${resp.status}\n\n${pretty}`)
    } catch (e: unknown) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-muted-foreground"
          onClick={runDiag}
        >
          <Bug className="mr-2 h-4 w-4" />
          Diagnóstico
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Diagnóstico de criação de fornecedor</DialogTitle>
          <DialogDescription>
            Teste server-side do create em &quot;suppliers&quot; com payload mínimo. Copie o JSON
            abaixo e cole na conversa para análise.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[50vh] overflow-auto rounded-md border bg-muted/40 p-3">
          {loading ? (
            <p className="text-sm text-muted-foreground">Executando diagnóstico...</p>
          ) : error ? (
            <p className="text-sm text-red-600 whitespace-pre-wrap">Falhou: {error}</p>
          ) : result ? (
            <pre className="text-xs whitespace-pre-wrap break-all font-mono">{result}</pre>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum resultado ainda — clique em “Executar diagnóstico”.
            </p>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={runDiag} disabled={loading}>
            Executar diagnóstico
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={loading || !result}
            onClick={() => {
              navigator.clipboard?.writeText(result)
            }}
          >
            Copiar JSON
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
