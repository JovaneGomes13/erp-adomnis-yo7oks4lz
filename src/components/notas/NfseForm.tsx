import { useMemo, useState } from 'react'
import { Loader2, Plus, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { LC116_SERVICES, EXIGIBILIDADE_ISS, NATUREZA_OPERACAO } from '@/lib/lc116'
import { createNfseNote, type NfseEmitter } from '@/services/nfse'
import type { ServicoFiscalData, ServicoIssCidade } from '@/services/catalog'
import type { TomadorPrefill } from '@/lib/nfse-tomador'
import { pickIssForService, parseEmitterCity } from '@/lib/nfse-iss'

// ---------- validação de dígitos CPF/CNPJ ----------
const onlyDigits = (v: string) => v.replace(/\D/g, '')

export const isValidCpf = (cpf: string) => {
  const c = onlyDigits(cpf)
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false
  let sum = 0
  for (let i = 0; i < 9; i++) sum += Number(c[i]) * (10 - i)
  let d1 = ((sum * 10) % 11) % 10
  if (d1 !== Number(c[9])) return false
  sum = 0
  for (let i = 0; i < 10; i++) sum += Number(c[i]) * (11 - i)
  const d2 = ((sum * 10) % 11) % 10
  return d2 === Number(c[10])
}

export const isValidCnpj = (cnpj: string) => {
  const c = onlyDigits(cnpj)
  if (c.length !== 14 || /^(\d)\1{13}$/.test(c)) return false
  const calc = (base: string) => {
    let sum = 0
    let pos = base.length - 7
    for (let i = 0; i < base.length; i++) {
      sum += Number(base[i]) * pos--
      if (pos < 2) pos = 9
    }
    const r = sum % 11
    return r < 2 ? 0 : 11 - r
  }
  return calc(c.slice(0, 12)) === Number(c[12]) && calc(c.slice(0, 13)) === Number(c[13])
}

export type Tomador = {
  nome: string
  docTipo: 'cpf' | 'cnpj'
  doc: string
  logradouro: string
  numero: string
  bairro: string
  cidade: string
  uf: string
  cep: string
  im: string
  email: string
}

export type Servico = {
  code: string
  descricao: string
  valor: number
  competencia: string
  aliquotaIss: number
  issRetido: boolean
  exigibilidade: string
  naturezaOperacao: string
}

export type IbsCbs = {
  indicador: 'none' | 'nao_incidencia' | 'suspensao'
  cbsAliquota: number
  cbsValor: number
  ibsAliquota: number
  ibsValor: number
}

const EMPTY_TOMADOR: Tomador = {
  nome: '',
  docTipo: 'cnpj',
  doc: '',
  logradouro: '',
  numero: '',
  bairro: '',
  cidade: '',
  uf: '',
  cep: '',
  im: '',
  email: '',
}

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

// Normaliza datas que podem chegar como string ISO (PocketBase), Date ou vazio
// e devolve 'YYYY-MM-DD' — só chama toISOString sobre um Date de verdade.
const toISODate = (value: string | Date | undefined): string => {
  if (!value) return new Date().toISOString().slice(0, 10)
  if (typeof value === 'string') return value.slice(0, 10)
  const d = value instanceof Date && !isNaN(value.getTime()) ? value : new Date()
  return d.toISOString().slice(0, 10)
}

// Pré-preenchimento a partir de um título de Contas a Receber existente (fluxo
// venda de serviços -> cobrança -> NFS-e): a nota fica VINCULADA ao título
// (receivable_id) e o hook do servidor NÃO cria um segundo título.
export type NfseFromReceivable = {
  receivableId: string
  description: string
  amount: number
  competence?: string
  dueDate?: string
  customerName?: string
  customerDoc?: string
  // Dados do cliente da venda (customers) para pré-preencher o passo 1.
  tomador?: TomadorPrefill
  // Serviço vinculado à venda (sale_items.product_id): códigos fiscais do cadastro.
  service?: { name: string; fiscal: Partial<ServicoFiscalData> }
  // Tabela de alíquotas de ISS por município do serviço (fiscal_iss_cities) —
  // usada para escolher a alíquota da nota pela cidade do EMISSOR.
  issCities?: ServicoIssCidade[]
}

export default function NfseForm({
  emitter,
  onEmitted,
  fromReceivable,
}: {
  emitter: NfseEmitter
  onEmitted?: () => void
  fromReceivable?: NfseFromReceivable | null
}) {
  const { toast } = useToast()
  const [step, setStep] = useState(1)
  const [tomador, setTomador] = useState<Tomador>(() => {
    if (!fromReceivable) return EMPTY_TOMADOR
    const doc = fromReceivable.customerDoc || ''
    return {
      ...EMPTY_TOMADOR,
      nome: fromReceivable.customerName || '',
      docTipo: doc.length === 11 ? 'cpf' : 'cnpj',
      doc,
      ...(fromReceivable.tomador ?? {}),
    }
  })
  // Alíquota de ISS herdada do serviço: linha de fiscal_iss_cities do MUNICÍPIO
  // DO EMISSOR (extraída do endereco do emissor); se a cidade não estiver na
  // tabela, cai para a alíquota geral do emissor (ou 2%). issOrigem/issCidade/
  // issCidadeEncontrada vão no dps_payload e o backend loga a escolha.
  const issSel = useMemo(
    () =>
      pickIssForService(
        (fromReceivable?.issCities ?? []) as any,
        parseEmitterCity(emitter?.endereco || ''),
        Number(emitter?.iss_rate) || 0,
      ),
    [emitter?.endereco, emitter?.iss_rate, fromReceivable?.issCities],
  )
  const [servico, setServico] = useState<Servico>(() => ({
    code: fromReceivable?.service?.fiscal?.lc116_code || '',
    descricao: fromReceivable?.description || '',
    valor: fromReceivable?.amount || 0,
    competencia: toISODate(fromReceivable?.competence || fromReceivable?.dueDate),
    aliquotaIss: issSel.rate,
    issRetido: Boolean(issSel.retained),
    exigibilidade: '1',
    naturezaOperacao: fromReceivable?.service?.fiscal?.operation_nature || '1',
  }))
  const [ibscbs, setIbsCbs] = useState<IbsCbs>({
    indicador: 'none',
    cbsAliquota: 0,
    cbsValor: 0,
    ibsAliquota: 0,
    ibsValor: 0,
  })
  const [saving, setSaving] = useState(false)

  const docValido = tomador.docTipo === 'cpf' ? isValidCpf(tomador.doc) : isValidCnpj(tomador.doc)

  const totals = useMemo(() => {
    const bruto = Number(servico.valor) || 0
    const iss = servico.issRetido ? (bruto * (Number(servico.aliquotaIss) || 0)) / 100 : 0
    const cbs = ibscbs.indicador === 'none' ? Number(ibscbs.cbsValor) || 0 : 0
    const ibs = ibscbs.indicador === 'none' ? Number(ibscbs.ibsValor) || 0 : 0
    const liquido = bruto - iss - cbs - ibs
    return { bruto, iss, cbs, ibs, liquido }
  }, [servico, ibscbs])

  const validateStep1 = () => {
    if (!tomador.nome) return 'Informe o nome/razão social do tomador.'
    if (!docValido)
      return tomador.docTipo === 'cpf'
        ? 'CPF inválido — verifique os dígitos.'
        : 'CNPJ inválido — verifique os dígitos.'
    if (!tomador.cidade || !tomador.uf) return 'Informe cidade e UF do tomador.'
    return null
  }

  const validateStep2 = () => {
    if (!servico.code) return 'Selecione o código de serviço da LC 116.'
    if (!servico.descricao) return 'Descreva o serviço prestado.'
    if (!servico.valor || servico.valor <= 0) return 'Informe o valor do serviço.'
    if (!servico.competencia) return 'Informe a data de competência.'
    return null
  }

  const handleEmit = async () => {
    const e1 = validateStep1()
    if (e1) return toast({ title: 'Tomador', description: e1, variant: 'destructive' })
    const e2 = validateStep2()
    if (e2) return toast({ title: 'Serviço', description: e2, variant: 'destructive' })

    setSaving(true)
    try {
      const fiscalServico = fromReceivable?.service?.fiscal
      // CNAE herdado: quando o serviço marca "usar CNAE principal da empresa"
      // (fiscal_use_company_cnae, toggle alimentado por nfse_emitters.cnae da
      // migration 0055), usa o CNAE DO EMISSOR; senão o CNAE do próprio serviço.
      const cnaeHerdado = fiscalServico?.use_company_cnae
        ? String(emitter?.cnae || fiscalServico?.cnae || '')
        : String(fiscalServico?.cnae || '')
      const dps = {
        dps: {
          servico: {
            codigoLC116: servico.code,
            descricao: servico.descricao,
            valorServicos: totals.bruto,
            competencia: servico.competencia,
            aliquotaISS: servico.aliquotaIss,
            issRetido: servico.issRetido,
            exigibilidadeISS: servico.exigibilidade,
            naturezaOperacao: servico.naturezaOperacao,
            codigoMunicipal: fiscalServico?.service_code_municipal || undefined,
            codigoMunicipalComplementar: fiscalServico?.complementary_municipal_code || undefined,
            nbs: fiscalServico?.nbs_code || undefined,
            cnae: cnaeHerdado || undefined,
            indicadorOperacao: fiscalServico?.operation_indicator || undefined,
            beneficioMunicipal: fiscalServico?.municipal_benefit_id || undefined,
            codigoSimples: fiscalServico?.simples_activity_code || undefined,
            classificacaoTributaria: fiscalServico?.tax_classification || undefined,
            codigoIbsCbs: fiscalServico?.ibs_cbs_operation_code || undefined,
            // Rastreio da alíquota de ISS herdada do serviço (nfse-iss.ts):
            // cidade/município usado na escolha, alíquota aplicada e a fonte
            // (tabela do serviço vs fallback do emissor) — o roteador de
            // transmissão loga exatamente isto no prefixo nfse/transmit:.
            issOrigem: issSel.source,
            issCidade: issSel.city,
            issCidadeEncontrada: issSel.cityFound,
          },
          valores: {
            valorServicos: totals.bruto,
            valorISS: totals.iss,
            issRetido: servico.issRetido,
            valorLiquido: totals.liquido,
            ibsCbs:
              ibscbs.indicador !== 'none'
                ? { indicador: ibscbs.indicador }
                : {
                    cbs: { aliquota: ibscbs.cbsAliquota, valor: ibscbs.cbsValor },
                    ibs: { aliquota: ibscbs.ibsAliquota, valor: ibscbs.ibsValor },
                  },
          },
          tomador: {
            nome: tomador.nome,
            tipoDocumento: tomador.docTipo,
            documento: onlyDigits(tomador.doc),
            endereco: {
              logradouro: tomador.logradouro,
              numero: tomador.numero,
              bairro: tomador.bairro,
              cidade: tomador.cidade,
              uf: tomador.uf,
              cep: onlyDigits(tomador.cep),
            },
            inscricaoMunicipal: tomador.im || undefined,
            email: tomador.email || undefined,
          },
          prestador: {
            razaoSocial: emitter.razao_social,
            cnpj: onlyDigits(emitter.cnpj),
            inscricaoMunicipal: emitter.im || undefined,
            regimeTributario: emitter.regime,
            ambiente: emitter.ambiente,
          },
        },
      }

      await createNfseNote({
        status: 'pronta_para_transmissao',
        dps_payload: dps,
        iss_value: totals.iss,
        iss_retained: servico.issRetido,
        cbs_value: ibscbs.indicador === 'none' ? ibscbs.cbsValor : 0,
        ibs_value: ibscbs.indicador === 'none' ? ibscbs.ibsValor : 0,
        tomador_data: tomador as any,
        service_description: servico.descricao,
        service_code: servico.code,
        competence_date: servico.competencia,
        gross_value: totals.bruto,
        net_value: totals.liquido,
        // Vínculo com o título existente: com receivable_id preenchido o hook
        // on_nfse_note_create.js NÃO cria novo Contas a Receber.
        ...(fromReceivable ? { receivable_id: fromReceivable.receivableId } : {}),
      })

      toast({
        title: 'NFS-e emitida',
        description: fromReceivable
          ? 'Nota gravada e vinculada ao título de Contas a Receber existente.'
          : 'Nota gravada com status pronta para transmissão e Contas a Receber criado.',
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
      setStep(1)
      setTomador(EMPTY_TOMADOR)
      setIbsCbs({ indicador: 'none', cbsAliquota: 0, cbsValor: 0, ibsAliquota: 0, ibsValor: 0 })
      setServico((s) => ({ ...s, code: '', descricao: '', valor: 0 }))
      onEmitted?.()
    } catch (err: any) {
      toast({
        title: 'Erro ao emitir',
        description: getErrorMessage(err) || 'Falha ao gravar a nota.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const inputCls = 'border-[#e6e6e6]'

  return (
    <div className="space-y-6">
      {fromReceivable && (
        <div className="rounded-lg border border-[#024756]/20 bg-[#024756]/5 px-4 py-3 text-sm">
          <p className="font-medium text-[#024756]">
            Emitindo NFS-e para o título: {fromReceivable.description}
          </p>
          {fromReceivable.service && (
            <p className="mt-1 text-muted-foreground">
              Serviço cadastrado: {fromReceivable.service.name} — códigos fiscais do cadastro do
              serviço aplicados à nota.
            </p>
          )}
          <p className="text-muted-foreground">
            Valor do título: {brl(fromReceivable.amount)} — a nota será vinculada a este título e
            nenhum segundo Contas a Receber será criado.
          </p>
        </div>
      )}

      {/* PASSO 1 — TOMADOR */}
      <Card className="border-[#e6e6e6]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#024756] text-sm text-white">
              1
            </span>
            Dados do Tomador
          </CardTitle>
          <CardDescription>
            Pessoa física ou jurídica a quem o serviço foi prestado.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2 md:col-span-2">
              <Label>Nome / Razão Social *</Label>
              <Input
                className={inputCls}
                value={tomador.nome}
                onChange={(e) => setTomador((p) => ({ ...p, nome: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Tipo de Documento</Label>
              <Select
                value={tomador.docTipo}
                onValueChange={(v) => setTomador((p) => ({ ...p, docTipo: v as 'cpf' | 'cnpj' }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cnpj">CNPJ</SelectItem>
                  <SelectItem value="cpf">CPF</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{tomador.docTipo === 'cpf' ? 'CPF *' : 'CNPJ *'}</Label>
              <Input
                className={inputCls}
                value={tomador.doc}
                onChange={(e) => setTomador((p) => ({ ...p, doc: e.target.value }))}
                placeholder={tomador.docTipo === 'cpf' ? '000.000.000-00' : '00.000.000/0000-00'}
              />
              {tomador.doc && !docValido && (
                <p className="text-xs text-destructive">
                  {tomador.docTipo === 'cpf' ? 'CPF inválido.' : 'CNPJ inválido.'}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Logradouro</Label>
              <Input
                className={inputCls}
                value={tomador.logradouro}
                onChange={(e) => setTomador((p) => ({ ...p, logradouro: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Número</Label>
              <Input
                className={inputCls}
                value={tomador.numero}
                onChange={(e) => setTomador((p) => ({ ...p, numero: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Bairro</Label>
              <Input
                className={inputCls}
                value={tomador.bairro}
                onChange={(e) => setTomador((p) => ({ ...p, bairro: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Cidade *</Label>
              <Input
                className={inputCls}
                value={tomador.cidade}
                onChange={(e) => setTomador((p) => ({ ...p, cidade: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>UF *</Label>
              <Input
                className={inputCls}
                maxLength={2}
                value={tomador.uf}
                onChange={(e) => setTomador((p) => ({ ...p, uf: e.target.value.toUpperCase() }))}
              />
            </div>
            <div className="space-y-2">
              <Label>CEP</Label>
              <Input
                className={inputCls}
                value={tomador.cep}
                onChange={(e) => setTomador((p) => ({ ...p, cep: e.target.value }))}
                placeholder="00000-000"
              />
            </div>
            <div className="space-y-2">
              <Label>Inscrição Municipal</Label>
              <Input
                className={inputCls}
                value={tomador.im}
                onChange={(e) => setTomador((p) => ({ ...p, im: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input
                className={inputCls}
                type="email"
                value={tomador.email}
                onChange={(e) => setTomador((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              onClick={() => {
                const err = validateStep1()
                if (err)
                  return toast({ title: 'Tomador', description: err, variant: 'destructive' })
                setStep(2)
              }}
              className="bg-[#024756] hover:bg-[#024756]/90 text-white"
            >
              Continuar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* PASSO 2 — SERVIÇO */}
      {step >= 2 && (
        <Card className="border-[#e6e6e6]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#024756] text-sm text-white">
                2
              </span>
              Dados do Serviço
            </CardTitle>
            <CardDescription>
              Classificação conforme a lista da LC 116/2003 e regras do ISS.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 md:col-span-2">
                <Label>Código de Serviço (LC 116/2003) *</Label>
                <Select
                  value={servico.code}
                  onValueChange={(v) => setServico((p) => ({ ...p, code: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o código de serviço" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {LC116_SERVICES.map((s) => (
                      <SelectItem key={s.code} value={s.code}>
                        {s.code} — {s.description}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Descrição do Serviço *</Label>
                <Input
                  className={inputCls}
                  value={servico.descricao}
                  onChange={(e) => setServico((p) => ({ ...p, descricao: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Valor do Serviço (R$) *</Label>
                <Input
                  className={inputCls}
                  type="number"
                  step="0.01"
                  min="0"
                  value={servico.valor || ''}
                  onChange={(e) => setServico((p) => ({ ...p, valor: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Data de Competência *</Label>
                <Input
                  className={inputCls}
                  type="date"
                  value={servico.competencia}
                  onChange={(e) => setServico((p) => ({ ...p, competencia: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Alíquota de ISS (%)</Label>
                <Input
                  className={inputCls}
                  type="number"
                  step="0.01"
                  value={servico.aliquotaIss}
                  onChange={(e) =>
                    setServico((p) => ({ ...p, aliquotaIss: Number(e.target.value) }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>ISS Retido</Label>
                <div className="flex h-10 items-center gap-2 rounded-md border border-[#e6e6e6] px-3">
                  <Switch
                    checked={servico.issRetido}
                    onCheckedChange={(v) => setServico((p) => ({ ...p, issRetido: v }))}
                  />
                  <span className="text-sm text-muted-foreground">
                    {servico.issRetido ? 'Sim — retido pelo tomador' : 'Não'}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Exigibilidade do ISS</Label>
                <Select
                  value={servico.exigibilidade}
                  onValueChange={(v) => setServico((p) => ({ ...p, exigibilidade: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXIGIBILIDADE_ISS.map((e) => (
                      <SelectItem key={e.code} value={e.code}>
                        {e.code} — {e.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Natureza da Operação</Label>
                <Select
                  value={servico.naturezaOperacao}
                  onValueChange={(v) => setServico((p) => ({ ...p, naturezaOperacao: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NATUREZA_OPERACAO.map((n) => (
                      <SelectItem key={n.code} value={n.code}>
                        {n.code} — {n.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                Voltar
              </Button>
              <Button
                onClick={() => {
                  const err = validateStep2()
                  if (err)
                    return toast({ title: 'Serviço', description: err, variant: 'destructive' })
                  setStep(3)
                }}
                className="bg-[#024756] hover:bg-[#024756]/90 text-white"
              >
                Continuar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* PASSO 3 — IBS/CBS (opcional) + RESUMO */}
      {step >= 3 && (
        <div className="space-y-6">
          <Card className="border-[#e6e6e6]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#024756]" />
                Grupo IBS / CBS (Reforma Tributária — LC 214/2025)
                <span className="ml-1 rounded bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                  opcional
                </span>
              </CardTitle>
              <CardDescription>
                Conforme Ato Conjunto RFB/CGIBS nº 7/2026 e domínios da NT 007. Obrigatório apenas a
                partir de 2027 — deixe em "não informado" se não se aplica.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 max-w-md">
                <Label>Indicador</Label>
                <Select
                  value={ibscbs.indicador}
                  onValueChange={(v) =>
                    setIbsCbs((p) => ({ ...p, indicador: v as IbsCbs['indicador'] }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Não informado (padrão)</SelectItem>
                    <SelectItem value="nao_incidencia">Não incidência / suspensão</SelectItem>
                    <SelectItem value="suspensao">Suspensão</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {ibscbs.indicador === 'none' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Alíquota CBS (%)</Label>
                    <Input
                      className={inputCls}
                      type="number"
                      step="0.01"
                      value={ibscbs.cbsAliquota || ''}
                      onChange={(e) =>
                        setIbsCbs((p) => ({ ...p, cbsAliquota: Number(e.target.value) }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Valor CBS (R$)</Label>
                    <Input
                      className={inputCls}
                      type="number"
                      step="0.01"
                      value={ibscbs.cbsValor || ''}
                      onChange={(e) =>
                        setIbsCbs((p) => ({ ...p, cbsValor: Number(e.target.value) }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Alíquota IBS (%)</Label>
                    <Input
                      className={inputCls}
                      type="number"
                      step="0.01"
                      value={ibscbs.ibsAliquota || ''}
                      onChange={(e) =>
                        setIbsCbs((p) => ({ ...p, ibsAliquota: Number(e.target.value) }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Valor IBS (R$)</Label>
                    <Input
                      className={inputCls}
                      type="number"
                      step="0.01"
                      value={ibscbs.ibsValor || ''}
                      onChange={(e) =>
                        setIbsCbs((p) => ({ ...p, ibsValor: Number(e.target.value) }))
                      }
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-[#e6e6e6]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#024756] text-sm text-white">
                  3
                </span>
                Resumo
              </CardTitle>
              <CardDescription>Valores calculados para a nota.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Base de cálculo (valor bruto)</span>
                <span>{brl(totals.bruto)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>
                  ISS{' '}
                  {servico.issRetido
                    ? `(retido, ${servico.aliquotaIss}%)`
                    : `(${servico.aliquotaIss}%, não retido — não desconta do líquido)`}
                </span>
                <span>{brl(totals.iss)}</span>
              </div>
              {ibscbs.indicador === 'none' && (totals.cbs > 0 || totals.ibs > 0) && (
                <>
                  <div className="flex justify-between text-sm">
                    <span>CBS</span>
                    <span>{brl(totals.cbs)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>IBS</span>
                    <span>{brl(totals.ibs)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between border-t pt-2 font-semibold">
                <span>Valor líquido</span>
                <span>{brl(totals.liquido)}</span>
              </div>
              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Voltar
                </Button>
                <Button
                  onClick={handleEmit}
                  disabled={saving}
                  className="bg-[#024756] hover:bg-[#024756]/90 text-white"
                >
                  {saving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="mr-2 h-4 w-4" />
                  )}
                  Emitir NFS-e
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
