import { useState } from 'react'
import {
  Building2,
  CheckCircle2,
  FileText,
  KeyRound,
  ListChecks,
  Loader2,
  Send,
  ShoppingCart,
  Store,
  UserRound,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { brl } from '@/lib/format'
import {
  transmitirNfe,
  nfeTransmitErrorMessage,
  type NfeEmitResult,
  type NfePendencia,
} from '@/services/nfe-emitter'

/** 0.0.358 — ícone por bloco de pendência (onde completar). */
const ONDE_ICONS: Record<string, typeof Building2> = {
  'Minha Empresa': Building2,
  'Cadastro do cliente': UserRound,
  'Emissor NFe': Store,
  'Dados da venda': ShoppingCart,
}

/** Agrupa pendências pelo bloco ("onde") mantendo a ordem de chegada. */
function agruparPendencias(pend: NfePendencia[]): { onde: string; itens: NfePendencia[] }[] {
  const ordem: string[] = []
  const grupos: Record<string, NfePendencia[]> = {}
  for (const p of pend) {
    const onde = p.onde || 'Outros'
    if (!grupos[onde]) {
      grupos[onde] = []
      ordem.push(onde)
    }
    grupos[onde].push(p)
  }
  return ordem.map((onde) => ({ onde, itens: grupos[onde] }))
}

type NfeEmitDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Venda vinculada (sale_id) — origem: listagem de vendas ou orçamento convertido. */
  saleId: string
  /** Rótulo exibido no título, ex.: "Venda #12" ou "Venda do orçamento nº 5". */
  title?: string
  customerName?: string
  total?: number
  /** Chamado quando a nota sai AUTORIZADA — a tela recarrega listas dependentes. */
  onAuthorized?: () => void
}

/**
 * Diálogo de emissão de NFe de produto (modelo 55): pede a senha do certificado
 * A1 (descartável), chama a rota existente /backend/v1/nfe/transmit e mostra o
 * resultado (AUTORIZADA com protocolo/chave ou REJEITADA com motivo da SEFAZ).
 * Reaproveitado pela listagem de Vendas de produtos e pelos Orçamentos de
 * produtos (aprovado/convertido).
 */
export default function NfeEmitDialog({
  open,
  onOpenChange,
  saleId,
  title,
  customerName,
  total,
  onAuthorized,
}: NfeEmitDialogProps) {
  const { toast } = useToast()
  const [certPassword, setCertPassword] = useState('')
  const [emitting, setEmitting] = useState(false)
  const [result, setResult] = useState<NfeEmitResult | null>(null)
  // 0.0.352 — motivo de erro/aborto ANTES de transmitir (a rota responde HTTP
  // 400 + { error } e transmitirNfe lança). Guardado aqui para aparecer DENTRO
  // do modal (bloco vermelho), não apenas no toast/nfe_diag.
  const [erroTransmissao, setErroTransmissao] = useState<string | null>(null)
  // 0.0.358 — revisão pré-transmissão: lista COMPLETA de pendências (status
  // 'revisao' da rota) exibida como checklist; substitui o texto único.
  const [pendencias, setPendencias] = useState<NfePendencia[] | null>(null)

  const reset = () => {
    setCertPassword('')
    setResult(null)
    setErroTransmissao(null)
    setPendencias(null)
  }

  const close = () => {
    if (emitting) return
    onOpenChange(false)
    reset()
  }

  const transmitir = async () => {
    if (!saleId || emitting) return
    setEmitting(true)
    setErroTransmissao(null)
    setPendencias(null)
    try {
      const res = await transmitirNfe(saleId, certPassword || undefined)
      // A rota devolve ok:false com o motivo real em `motivo` (HTTP 200) —
      // tratar aqui em vez de cair no catch com o texto genérico de rede.
      if (!res.ok && res.motivo) {
        setResult(res)
        toast({
          title: 'Transmissão não concluída',
          description: res.motivo,
          variant: 'destructive',
        })
        return
      }
      setResult(res)
      // Rota v2 (passo 4): enquanto a transmissão/assinatura à SEFAZ não estão
      // implementadas, a rota responde ok:true + status:'montado' quando o
      // envelope 4.00 passa nas guardas — exibido como resultado POSITIVO
      // próprio (não é "rejeitada" nem "autorizada").
      if (res.status === 'montado') {
        toast({
          title: 'Envelope 4.00 montado (rota v2)',
          description: `Chave: ${(res.chave || '').slice(0, 10)}… Número: ${res.numero || '—'}`,
          className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
        })
        return
      }
      if (res.status === 'autorizada' || res.already) {
        toast({
          title: 'NFe autorizada pela SEFAZ!',
          description: `Chave: ${(res.chave || '').slice(0, 10)}… Protocolo: ${res.protocolo || '—'}`,
          className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
        })
        onAuthorized?.()
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setErroTransmissao(msg)
      // 0.0.358 — pendências da revisão pré-transmissão: exibe o checklist
      // COMPLETO (agrupado por onde completar) dentro do modal.
      const pend = (err as { pendencias?: NfePendencia[] })?.pendencias
      if (Array.isArray(pend) && pend.length > 0) {
        setPendencias(pend)
      }
      toast({
        title: pend?.length ? 'Revisão encontrou pendências' : 'Erro de comunicação / transmissão',
        description: pend?.length
          ? `${pend.length} pendência(s) — complete os dados e tente novamente.`
          : msg,
        variant: 'destructive',
      })
    } finally {
      setEmitting(false)
    }
  }

  const autorizada = !!result && (result.status === 'autorizada' || !!result.already)
  // Rota v2 (passo 4): enquanto a transmissão à SEFAZ não está implementada,
  // o sucesso da rota é status:'montado' (envelope 4.00 montado e validado).
  const montado = !!result && result.status === 'montado'
  const motivo = nfeTransmitErrorMessage(result, 'Rejeição retornada pelo WebService da SEFAZ.')
  // Erro de TRANSPORTE (sem cStat da SEFAZ): o backend prefixa com
  // "Erro de comunicação com a SEFAZ: ..." — título próprio, estilo de erro de
  // rede; o título de REJEIÇÃO fica só para motivo real da SEFAZ (cStat/xMotivo).
  const isErroComunicacao = /^Erro de comunicação com a SEFAZ/i.test(motivo)

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) close()
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#024756]" /> Emitir NFe — {title || 'Venda'}
          </DialogTitle>
          <DialogDescription>
            Transmissão para a SEFAZ Ceará (homologação). A senha do certificado A1 é descartável e
            exigida para esta emissão.
          </DialogDescription>
        </DialogHeader>

        {!result ? (
          <div className="space-y-4 py-2">
            <div className="rounded-md bg-muted/40 p-3 text-xs text-muted-foreground space-y-1">
              <div>
                <strong>Cliente:</strong> {customerName || 'Não identificado'}
              </div>
              <div>
                <strong>Valor total:</strong> {brl(Number(total) || 0)}
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="emit-cert-pass"
                className="flex items-center gap-1.5 text-sm font-medium"
              >
                <KeyRound className="h-4 w-4 text-muted-foreground" /> Senha do Certificado Digital
                A1
              </Label>
              <Input
                id="emit-cert-pass"
                type="password"
                autoComplete="current-password"
                autoFocus
                placeholder="Digite a senha do .pfx (ou em branco se já salva)"
                value={certPassword}
                onChange={(e) => setCertPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void transmitir()
                  }
                }}
              />
              <p className="text-xs text-muted-foreground">
                A senha é usada apenas nesta transmissão e não fica armazenada em texto puro.
              </p>
            </div>

            {/* 0.0.358 — REVISÃO PRÉ-TRANSMISSÃO: checklist COMPLETO, agrupado
                pelo lugar onde completar (Minha Empresa, cadastro do cliente,
                Emissor NFe, dados da venda). Substitui o texto único que só
                mostrava a primeira causa do aborto. */}
            {pendencias && pendencias.length > 0 && (
              <div
                role="alert"
                className="rounded-lg border border-amber-300 bg-amber-50/60 p-3 space-y-2"
              >
                <div className="flex items-center gap-2 font-semibold text-amber-900">
                  <ListChecks className="h-4 w-4 text-amber-700" /> Revisão pré-transmissão —{' '}
                  {pendencias.length} pendência{pendencias.length > 1 ? 's' : ''} encontrada
                  {pendencias.length > 1 ? 's' : ''}
                </div>
                <p className="text-xs text-amber-900/80">
                  Nada foi transmitido. Complete os itens abaixo e transmita novamente.
                </p>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {agruparPendencias(pendencias).map((grupo) => {
                    const Icone = ONDE_ICONS[grupo.onde] || ListChecks
                    return (
                      <div
                        key={grupo.onde}
                        className="rounded-md border border-amber-200 bg-white/70 p-2 space-y-1.5"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#024756]">
                          <Icone className="h-3.5 w-3.5" /> {grupo.onde}
                          <Badge
                            variant="outline"
                            className="ml-auto h-5 border-amber-300 px-1.5 text-[10px] text-amber-800"
                          >
                            {grupo.itens.length}
                          </Badge>
                        </div>
                        <ul className="space-y-1">
                          {grupo.itens.map((p, idx) => (
                            <li
                              key={p.campo + '-' + idx}
                              className="flex items-start gap-1.5 text-xs text-amber-950"
                            >
                              <XCircle className="mt-0.5 h-3 w-3 shrink-0 text-rose-500" />
                              <span>{p.mensagem}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* 0.0.352 — aborte ANTES de transmitir (ex.: município do emitente
                ausente na tabela IBGE) ou falha da rota: o MOTIVO aparece AQUI,
                dentro do modal, diferenciando "não processou" de "processou e
                abortou" — antes só ia para o toast/nfe_diag. */}
            {erroTransmissao && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50/50 p-3 space-y-1"
              >
                <div className="flex items-center gap-2 font-semibold text-rose-800">
                  <XCircle className="h-4 w-4 text-rose-600" /> Não foi possível transmitir
                </div>
                <p className="break-words rounded bg-rose-100/60 p-2 font-mono text-xs text-rose-900">
                  {erroTransmissao}
                </p>
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button variant="outline" onClick={close} disabled={emitting}>
                Cancelar
              </Button>
              <Button
                onClick={() => void transmitir()}
                disabled={emitting || !saleId}
                className="bg-[#024756] hover:bg-[#024756]/90 text-white"
              >
                {emitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Transmitindo à SEFAZ...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" /> Transmitir NFe
                  </>
                )}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4 py-2">
            {montado ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-emerald-800">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Envelope 4.00 montado (rota
                  v2)
                </div>
                <div className="space-y-1 font-mono text-xs text-emerald-950">
                  <div>
                    <strong>Número:</strong> {result.numero || '—'}
                  </div>
                  <div>
                    <strong>Série:</strong> {result.serie || '—'}
                  </div>
                  {result.chave && (
                    <div className="break-all">
                      <strong>Chave:</strong> {result.chave}
                    </div>
                  )}
                </div>
                <p className="text-xs text-emerald-900/80">
                  {result.motivo ||
                    'Envelope montado e validado. Transmissão à SEFAZ e assinatura ainda não implementadas.'}
                </p>
              </div>
            ) : autorizada ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-emerald-800">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" /> NFe AUTORIZADA PELA SEFAZ
                </div>
                <div className="space-y-1 font-mono text-xs text-emerald-950">
                  <div>
                    <strong>Número:</strong> {result.numero || '—'}
                  </div>
                  {result.protocolo && (
                    <div>
                      <strong>Protocolo:</strong> {result.protocolo}
                    </div>
                  )}
                  {result.chave && (
                    <div className="break-all">
                      <strong>Chave:</strong> {result.chave}
                    </div>
                  )}
                </div>
              </div>
            ) : isErroComunicacao ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-amber-800">
                  <XCircle className="h-5 w-5 text-amber-600" /> Erro de comunicação com a SEFAZ
                </div>
                <div className="text-xs text-amber-900">
                  <strong>Detalhe:</strong>
                  <p className="mt-1 break-words rounded bg-amber-100/60 p-2 font-mono">{motivo}</p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-4 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-rose-800">
                  <XCircle className="h-5 w-5 text-rose-600" /> NFe REJEITADA / NÃO AUTORIZADA
                </div>
                <div className="text-xs text-rose-900">
                  <strong>Motivo da SEFAZ:</strong>
                  <p className="mt-1 break-words rounded bg-rose-100/60 p-2 font-mono">{motivo}</p>
                  {/* 0.0.346 — lint do leiaute 4.00 rodado no hook antes da
                      transmissão: valida ordem XSD, tags obrigatórias e
                      atributos do envelope; a primeira violação é nomeada. */}
                  {result.lint && (
                    <div className="mt-2">
                      <strong>Lint leiaute 4.00:</strong>{' '}
                      {result.lint.ok ? (
                        <span className="font-medium text-emerald-700">OK — zero violações</span>
                      ) : (
                        <span className="font-medium text-rose-700">
                          violação: {result.lint.violations?.[0] || 'ver nfe_diag'}
                        </span>
                      )}
                    </div>
                  )}
                  {/* 0.0.344 — corpo bruto da resposta da SEFAZ (contém o campo
                      exato apontado pela validação de schema) */}
                  {result.sefaz_raw && (
                    <div className="mt-2">
                      <strong>Resposta completa da SEFAZ:</strong>
                      <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded bg-rose-100/60 p-2 font-mono text-[10px] leading-snug">
                        {result.sefaz_raw}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button onClick={close} className="w-full sm:w-auto">
                Fechar
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
