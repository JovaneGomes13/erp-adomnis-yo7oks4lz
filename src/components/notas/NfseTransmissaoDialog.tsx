import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Landmark,
  Loader2,
  Send,
  ShieldCheck,
  User,
  Wrench,
  Scale,
  CalendarDays,
  Sparkles,
  ClipboardCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { EXIGIBILIDADE_ISS, LC116_SERVICES } from '@/lib/lc116'
import {
  authorizeNfseNote,
  isNfseAutorizada,
  type NfseEmitter,
  type NfseNote,
} from '@/services/nfse'
import { transmitNfseNote, NfseNoCertificateError } from '@/services/nfse-transmit'

const brl = (v: number) =>
  (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const fmtDateTime = (d?: string) => {
  if (!d) return ''
  const dt = new Date(d)
  return isNaN(dt.getTime())
    ? d
    : dt.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

const EMISSOR_NACIONAL_URL = 'https://www.nfse.gov.br/EmissorNacional'

// Blocos de dados exatamente como o Emissor Web do portal nacional pede. Cada
// valor tem botão de copiar (o portal não tem importação — o usuário cola campo
// a campo). Nada aqui transmite: só copia, orienta e registra o resultado.
type DataBlock = {
  key: string
  title: string
  icon: React.ReactNode
  rows: { label: string; value: string }[]
}

const CopyRow = ({ label, value }: { label: string; value: string }) => {
  const { toast } = useToast()
  if (!value) return null
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      toast({ title: 'Copiado', description: `${label}: ${value}` })
    } catch {
      toast({
        title: 'Não foi possível copiar',
        description: 'Copie manualmente.',
        variant: 'destructive',
      })
    }
  }
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 border-b border-[#e6e6e6]/60 last:border-0">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium break-all">{value}</p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 shrink-0 text-[#024756] hover:text-[#024756]"
        onClick={copy}
      >
        <Copy className="h-3.5 w-3.5" />
      </Button>
    </div>
  )
}

const DataBlockCard = ({ block }: { block: DataBlock }) => (
  <div className="rounded-lg border border-[#e6e6e6] bg-white">
    <div className="flex items-center gap-2 px-4 py-3 border-b border-[#e6e6e6] bg-muted/30 rounded-t-lg">
      {block.icon}
      <p className="font-semibold text-sm text-[#024756]">{block.title}</p>
    </div>
    <div className="px-4 py-2">
      {block.rows
        .filter((r) => r.value)
        .map((r) => (
          <CopyRow key={r.label} label={r.label} value={r.value} />
        ))}
    </div>
  </div>
)

const STEPS = [
  {
    title: '1. Acesse o Emissor Nacional',
    text: 'Abra o portal (botão abaixo), faça login com sua conta gov.br e escolha "Emitir NFS-e".',
  },
  {
    title: '2. Preencha os dados',
    text: 'Preencha os blocos do formulário do portal com os valores ao lado — use os botões de copiar para não errar nenhum campo.',
  },
  {
    title: '3. Confira o resumo e emita',
    text: 'Revise o resumo no portal e clique em "Emitir". O portal gera a chave de acesso (44 dígitos) e o número da NFS-e.',
  },
  {
    title: '4. Registre aqui o resultado',
    text: 'Cole a chave de acesso e o número da NFS-e no formulário abaixo e salve — a nota passa a "Autorizada" no ERP.',
  },
]

// Transmissão DIRETA (Parte 2): o botão principal "Transmitir" envia a nota ao
// Emissor Nacional via backend (mTLS com o Certificado A1). O fluxo assistido
// copiar/colar do portal permanece abaixo como CONTINGÊNCIA.

export default function NfseTransmissaoDialog({
  note,
  emitter,
  open,
  onOpenChange,
  onAuthorized,
}: {
  note: NfseNote | null
  emitter: NfseEmitter | null
  open: boolean
  onOpenChange: (o: boolean) => void
  onAuthorized: () => void
}) {
  const { toast } = useToast()
  const [transmitting, setTransmitting] = useState(false)
  const [transmitError, setTransmitError] = useState('')
  const [noCertificate, setNoCertificate] = useState(false)
  const [accessKey, setAccessKey] = useState('')
  const [fiscalNumber, setFiscalNumber] = useState('')
  const [authorizedAt, setAuthorizedAt] = useState('')
  const [portalProtocol, setPortalProtocol] = useState('')
  const [saving, setSaving] = useState(false)

  // Reset dos campos quando abre para outra nota.
  const noteId = note?.id ?? ''
  const [lastNoteId, setLastNoteId] = useState(noteId)
  if (noteId !== lastNoteId) {
    setLastNoteId(noteId)
    setAccessKey('')
    setFiscalNumber('')
    setAuthorizedAt('')
    setPortalProtocol('')
    setTransmitError('')
    setNoCertificate(false)
  }

  const blocks: DataBlock[] = useMemo(() => {
    if (!note) return []
    const t = (note.tomador_data || {}) as Record<string, any>
    const tomadorEndereco = [
      t.logradouro && `${t.logradouro}${t.numero ? `, ${t.numero}` : ''}`,
      t.bairro,
      t.cidade && `${t.cidade}${t.uf ? `/${t.uf}` : ''}`,
      t.cep && `CEP ${t.cep}`,
    ]
      .filter(Boolean)
      .join(' — ')
    const service = LC116_SERVICES.find((s) => s.code === note.service_code)
    const exig = EXIGIBILIDADE_ISS.find(
      (e) => e.code === note.dps_payload?.dps?.servico?.exigibilidadeISS,
    )
    const natureza = note.dps_payload?.dps?.servico?.naturezaOperacao
    return [
      {
        key: 'prestador',
        title: 'Prestador',
        icon: <Landmark className="h-4 w-4 text-[#024756]" />,
        rows: [
          { label: 'Razão social', value: emitter?.razao_social || '' },
          { label: 'CNPJ', value: emitter?.cnpj || '' },
          { label: 'Inscrição municipal', value: emitter?.im || '' },
          { label: 'Endereço', value: emitter?.endereco || '' },
          { label: 'E-mail', value: emitter?.email || '' },
          { label: 'Regime tributário', value: emitter?.regime || '' },
        ],
      },
      {
        key: 'tomador',
        title: 'Tomador',
        icon: <User className="h-4 w-4 text-[#024756]" />,
        rows: [
          { label: 'Nome / Razão social', value: t.nome || '' },
          { label: t.docTipo === 'cpf' ? 'CPF' : 'CNPJ', value: t.doc || '' },
          { label: 'Inscrição municipal', value: t.im || '' },
          { label: 'Endereço', value: tomadorEndereco },
          { label: 'E-mail', value: t.email || '' },
        ],
      },
      {
        key: 'servico',
        title: 'Serviço',
        icon: <Wrench className="h-4 w-4 text-[#024756]" />,
        rows: [
          { label: 'Código LC 116', value: note.service_code || '' },
          {
            label: 'Descrição do código',
            value: service ? service.description : '',
          },
          { label: 'Discriminação do serviço', value: note.service_description || '' },
          { label: 'Valor dos serviços', value: brl(note.gross_value) },
        ],
      },
      {
        key: 'tributacao',
        title: 'Tributação',
        icon: <Scale className="h-4 w-4 text-[#024756]" />,
        rows: [
          { label: 'Regime tributário', value: emitter?.regime || '' },
          { label: 'Exigibilidade do ISS', value: exig ? `${exig.code} — ${exig.label}` : '' },
          {
            label: 'Natureza da operação',
            value: natureza ? `Código ${natureza}` : '',
          },
          { label: 'ISS retido', value: note.iss_retained ? 'Sim' : 'Não' },
          {
            label: 'Alíquota ISS (%)',
            value:
              note.dps_payload?.dps?.servico?.aliquotaISS != null
                ? String(note.dps_payload.dps.servico.aliquotaISS)
                : '',
          },
          { label: 'Valor do ISS', value: Number(note.iss_value) > 0 ? brl(note.iss_value) : '' },
        ],
      },
      {
        key: 'competencia',
        title: 'Competência',
        icon: <CalendarDays className="h-4 w-4 text-[#024756]" />,
        rows: [
          {
            label: 'Competência da prestação',
            value: note.competence_date ? String(note.competence_date).slice(0, 10) : '',
          },
        ],
      },
      {
        key: 'ibscbs',
        title: 'IBS / CBS (Reforma Tributária)',
        icon: <Sparkles className="h-4 w-4 text-[#024756]" />,
        rows:
          Number(note.cbs_value) > 0 || Number(note.ibs_value) > 0
            ? [
                { label: 'Valor CBS', value: brl(note.cbs_value) },
                { label: 'Valor IBS', value: brl(note.ibs_value) },
              ]
            : [{ label: 'Indicador', value: 'Não informado (padrão)' }],
      },
    ]
  }, [note, emitter])

  // Chave de acesso: 44 dígitos numéricos. O dígito de verificação do padrão
  // nacional usa módulo 41/DACTE-like — validação forte aqui geraria falso
  // negativo; o portal é a fonte da verdade, então exigimos os 44 numéricos.
  const keyDigits = accessKey.replace(/\D/g, '')
  const keyValid = keyDigits.length === 44
  const numberValid = fiscalNumber.trim().length > 0
  const canSave = keyValid && numberValid && !saving

  const handleTransmit = async () => {
    if (!note) return
    setTransmitting(true)
    setTransmitError('')
    setNoCertificate(false)
    try {
      const res = await transmitNfseNote(note.id)
      toast({
        title: 'NFS-e autorizada no Emissor Nacional',
        description: `Chave ${res.access_key} • número ${res.fiscal_number}`,
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
      onOpenChange(false)
      onAuthorized()
    } catch (err: any) {
      if (err instanceof NfseNoCertificateError) {
        setNoCertificate(true)
        setTransmitError(err.message)
      } else {
        setTransmitError(err.message || 'Falha na transmissão.')
      }
    } finally {
      setTransmitting(false)
    }
  }

  const handleSave = async () => {
    if (!note) return
    if (!keyValid) {
      toast({
        title: 'Chave de acesso inválida',
        description: 'A chave de acesso da NFS-e tem exatamente 44 dígitos numéricos.',
        variant: 'destructive',
      })
      return
    }
    if (!numberValid) {
      toast({
        title: 'Número da NFS-e obrigatório',
        description: 'Informe o número atribuído pelo fisco no portal.',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    try {
      await authorizeNfseNote(note.id, {
        access_key: keyDigits,
        fiscal_number: fiscalNumber.trim(),
        authorized_at: authorizedAt
          ? new Date(authorizedAt).toISOString()
          : new Date().toISOString(),
        portal_protocol: portalProtocol.trim() || undefined,
      })
      toast({
        title: 'NFS-e autorizada',
        description: `Nota nº ${note.number} registrada como Autorizada no ERP.`,
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
      onOpenChange(false)
      onAuthorized()
    } catch (err: any) {
      toast({
        title: 'Erro ao registrar autorização',
        description: getErrorMessage(err) || 'Falha ao salvar os dados da nota autorizada.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Transmissão ao Emissor Nacional — NFS-e nº {note?.number}
          </DialogTitle>
          <DialogDescription>
            A transmissão é feita no portal gov.br (nfse.gov.br/EmissorNacional). Siga os passos,
            copie os valores e registre aqui o resultado da emissão.
          </DialogDescription>
        </DialogHeader>

        {note && isNfseAutorizada(note) && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 space-y-1 text-sm">
            <p className="flex items-center gap-2 font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> NFS-e Autorizada no fisco — recibo
            </p>
            {note.access_key && (
              <div className="flex items-center justify-between gap-2">
                <p className="break-all font-mono text-xs">
                  Chave de acesso: <strong>{note.access_key}</strong>
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 shrink-0"
                  onClick={() => navigator.clipboard?.writeText(note.access_key)}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
            {note.fiscal_number && (
              <p>
                Número da NFS-e (fisco): <strong>{note.fiscal_number}</strong>
              </p>
            )}
            {note.authorized_at && <p>Emissão no fisco: {fmtDateTime(note.authorized_at)}</p>}
            {note.portal_protocol && <p>Protocolo/observação: {note.portal_protocol}</p>}
            <p className="text-xs text-muted-foreground">
              Nota já autorizada: não é possível transmitir novamente. O cancelamento é manual, no
              portal do fisco.
            </p>
          </div>
        )}

        {note && !isNfseAutorizada(note) && (
          <div className="space-y-5">
            {/* ---------- Transmissão DIRETA (Parte 2) ---------- */}
            <div className="rounded-lg border border-[#024756]/40 bg-[#024756]/5 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#024756]" />
                <p className="font-semibold text-sm text-[#024756]">
                  Transmissão direta ao Emissor Nacional
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                Envia a nota ao portal nfse.gov.br automaticamente, com o Certificado Digital A1 da
                empresa — sem abrir o Emissor, sem copiar e colar. O fluxo assistido abaixo continua
                disponível como contingência.
              </p>

              {noCertificate && (
                <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                  <p className="flex items-center gap-2 font-medium">
                    <AlertTriangle className="h-4 w-4" /> Nenhum Certificado Digital A1 cadastrado
                    para esta empresa.
                  </p>
                  <p className="mt-1">
                    Cadastre o .pfx em{' '}
                    <a
                      href="/configuracoes/minha-empresa"
                      className="font-semibold underline hover:text-amber-700"
                    >
                      Empresa → Certificado Digital A1
                    </a>{' '}
                    para transmitir diretamente — ou use o fluxo assistido abaixo.
                  </p>
                </div>
              )}

              {transmitError && !noCertificate && (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">
                  <p className="flex items-center gap-2 font-medium text-destructive">
                    <AlertTriangle className="h-4 w-4" /> A transmissão foi recusada
                  </p>
                  <p className="mt-1 text-destructive/90 break-words">{transmitError}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    A nota permanece no estado anterior — corrija o apontado e tente novamente, ou
                    use o fluxo assistido abaixo.
                  </p>
                </div>
              )}

              <Button
                className="bg-[#024756] hover:bg-[#024756]/90 text-white"
                disabled={transmitting}
                onClick={handleTransmit}
              >
                {transmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                {transmitting ? 'Transmitindo ao fisco…' : 'Transmitir ao Emissor Nacional'}
              </Button>
            </div>

            {/* ---------- Contingência: fluxo assistido copiar/colar ---------- */}
            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-border" />
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                ou — contingência manual (copiar/colar)
              </p>
              <div className="h-px flex-1 bg-border" />
            </div>

            {/* Passo a passo do portal */}
            <ol className="space-y-2">
              {STEPS.map((s) => (
                <li key={s.title} className="flex gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600" />
                  <p>
                    <span className="font-medium text-[#024756]">{s.title}: </span>
                    <span className="text-muted-foreground">{s.text}</span>
                  </p>
                </li>
              ))}
            </ol>

            <Button
              variant="outline"
              className="border-[#024756] text-[#024756] hover:bg-[#024756]/5"
              onClick={() => window.open(EMISSOR_NACIONAL_URL, '_blank', 'noopener')}
            >
              <ExternalLink className="mr-2 h-4 w-4" /> Abrir nfse.gov.br/EmissorNacional
            </Button>

            {/* Blocos de dados do portal */}
            <div className="grid grid-cols-1 gap-4">
              {blocks.map((b) => (
                <DataBlockCard key={b.key} block={b} />
              ))}
            </div>

            {/* Registro do resultado (bloqueado para nota já autorizada) */}
            <div className="rounded-lg border border-[#024756]/25 bg-[#024756]/5 p-4 space-y-3">
              <p className="font-semibold text-sm text-[#024756]">
                Após emitir no portal, registre o resultado
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Chave de acesso (44 dígitos) *</Label>
                  <Input
                    value={accessKey}
                    onChange={(e) => setAccessKey(e.target.value)}
                    placeholder="Colar a chave de acesso da NFS-e"
                  />
                  {accessKey && !keyValid && (
                    <p className="text-xs text-destructive">
                      A chave tem {keyDigits.length} dígito(s) — são 44 numéricos.
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Número da NFS-e (fisco) *</Label>
                  <Input
                    value={fiscalNumber}
                    onChange={(e) => setFiscalNumber(e.target.value)}
                    placeholder="Ex.: 12345"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Data/hora de emissão no fisco</Label>
                  <Input
                    type="datetime-local"
                    value={authorizedAt}
                    onChange={(e) => setAuthorizedAt(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Protocolo / observação (opcional)</Label>
                  <Input
                    value={portalProtocol}
                    onChange={(e) => setPortalProtocol(e.target.value)}
                    placeholder="Protocolo do portal, se houver"
                  />
                </div>
              </div>
              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <ClipboardCheck className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                Ao salvar, a nota passa para o status <strong>Autorizada</strong> e passa a exibir a
                chave/número no recibo e na venda vinculada. O cancelamento continua manual, no
                portal do fisco.
              </p>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          {note && isNfseAutorizada(note) ? (
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => onOpenChange(false)}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" /> Nota autorizada
            </Button>
          ) : (
            <Button
              className="bg-[#024756] hover:bg-[#024756]/90 text-white"
              disabled={!canSave}
              onClick={handleSave}
            >
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Registrar autorização
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
