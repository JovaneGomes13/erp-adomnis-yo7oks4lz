import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, MoreVertical, RefreshCw, X, Search, Plus } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import { getCustomers, createCustomer, type CustomerRecord } from '@/services/customers'
import { withCompanyFilter, withCompany, strictCompanyFilter } from '@/lib/company'
import { getBankAccounts } from '@/services/financial'
import { getSales } from '@/services/sales'
import { brl, todayISO } from '@/lib/format'
import { cn } from '@/lib/utils'
import { SaveErrorPanel } from '@/components/cadastros/SaveErrorPanel'
import { NovoProdutoModal } from '@/components/cadastros/NovoProdutoModal'
import ServicoCatalogoCombo, { type ServicoOption } from './ServicoCatalogoCombo'
import { ParcelasEditorDialog, type Parcela } from './ParcelasEditorDialog'
import { fiscalFieldsOfService } from '@/services/catalog'

export type NovaVendaTipo = 'servico' | 'produto'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  tipo?: NovaVendaTipo
  modo?: 'venda' | 'orcamento'
  onSaved?: () => void
}

type ItemLinha = { descricao: string; qtd: number; valorUnit: number; productId?: string }
export type { ServicoOption }

const FORMAS_PAGTO = ['Dinheiro', 'PIX', 'Débito', 'Crédito']
const SITUACOES = ['Aprovado', 'Em negociação', 'Cancelado']
const NATUREZAS_OPERACAO = [
  'Venda de serviço',
  'Serviço sujeito a ISS retido',
  'Serviço de transporte',
  'Outro',
]

type CustomerOption = Pick<CustomerRecord, 'id' | 'name'> & { document?: string }
type CategoryOption = { id: string; name: string; parent_id?: string }
type SellerOption = { id: string; name: string }
type BankAccountOption = { id: string; name: string }

type PaymentLine = {
  forma: string
  contaId: string
  condicao: 'À vista' | 'Parcelado'
  vencimento: string
  parcelas: Parcela[]
}

const percentualTexto = (_pg: PaymentLine) => '100 %'

function emptyPayment(vencimento: string): PaymentLine {
  return { forma: 'Dinheiro', contaId: '', condicao: 'À vista', vencimento, parcelas: [] }
}

function NovaVendaFormContent({
  tipo,
  modo = 'venda',
  open,
  onOpenChange,
  onSaved,
  nextNumber,
  setNextNumber,
  reloadNextNumber,
  reloadingNumber,
  customers,
  categories,
  costCenters,
  sellers,
  bankAccounts,
  servicos,
  onSaveNovoServico,
  reloadServicos,
}: {
  tipo: NovaVendaTipo
  open: boolean
  onOpenChange: (o: boolean) => void
  onSaved?: () => void
  nextNumber: number
  setNextNumber: (n: number) => void
  reloadNextNumber: () => void
  reloadingNumber: boolean
  customers: CustomerOption[]
  categories: CategoryOption[]
  costCenters: CategoryOption[]
  sellers: SellerOption[]
  bankAccounts: BankAccountOption[]
  servicos: ServicoOption[]
  onSaveNovoServico: (data: any) => Promise<unknown>
  reloadServicos: () => Promise<ServicoOption[]>
  modo?: 'venda' | 'orcamento'
}) {
  const { toast } = useToast()
  const { user } = useAuth()
  const tipoLabel = tipo === 'produto' ? 'Produto' : 'Serviço'

  // ------- estado do formulário -------
  const [numeroVenda, setNumeroVenda] = useState('')
  const [situacao, setSituacao] = useState('Aprovado')
  const [clienteId, setClienteId] = useState('')
  const [novoClienteNome, setNovoClienteNome] = useState('')
  // Cliente novo digitado no campo extra (ainda sem registro no cadastro)
  const novoCliente = clienteId === '' && novoClienteNome.trim() !== ''
  const [dataVenda, setDataVenda] = useState(todayISO())
  const [categoriaId, setCategoriaId] = useState('')
  const [centroCustoId, setCentroCustoId] = useState('')
  const [vendedorId, setVendedorId] = useState('')
  const [detalharItens, setDetalharItens] = useState(false)
  const [descServico, setDescServico] = useState('')
  // Serviço escolhido no combo (sem "Detalhar itens"): fonte do product_id
  // gravado no sale_items — mantém o vínculo com o catálogo.
  const [servicoSelecionadoId, setServicoSelecionadoId] = useState('')
  const [valorVenda, setValorVenda] = useState('')
  const [itens, setItens] = useState<ItemLinha[]>([{ descricao: '', qtd: 1, valorUnit: 0 }])
  const [descontoTipo, setDescontoTipo] = useState<'R$' | '%'>('R$')
  const [desconto, setDesconto] = useState('')
  const [pagamentos, setPagamentos] = useState<PaymentLine[]>([emptyPayment(todayISO())])
  const [natureza, setNatureza] = useState('')
  const [naturezaLivre, setNaturezaLivre] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [parcelasDialog, setParcelasDialog] = useState(false)
  const [tipoVenda, setTipoVenda] = useState<'Orçamento' | 'Venda avulsa' | 'Venda recorrente'>(
    modo === 'orcamento' ? 'Orçamento' : 'Venda avulsa',
  )
  const [saveError, setSaveError] = useState<unknown>(null)
  // Cadastro de serviço a partir da venda: Dialog sobreposto (navegação de rota
  // perderia cliente/parcelas preenchidos). Ao salvar, o catálogo recarrega e o
  // serviço criado é pré-selecionado no item atual.
  const [cadastroOpen, setCadastroOpen] = useState(false)
  const [pendingIdx, setPendingIdx] = useState<number | null>(null)

  // Reset ao reabrir
  useEffect(() => {
    if (!open) return
    setNumeroVenda(String(nextNumber))
    setSituacao('Aprovado')
    setTipoVenda(modo === 'orcamento' ? 'Orçamento' : 'Venda avulsa')
    setSaveError(null)
    setClienteId('')
    setNovoClienteNome('')
    setDataVenda(todayISO())
    setCategoriaId('')
    setCentroCustoId('')
    setVendedorId('')
    setDetalharItens(false)
    setDescServico('')
    setServicoSelecionadoId('')
    setValorVenda('')
    setItens([{ descricao: '', qtd: 1, valorUnit: 0 }])
    setDescontoTipo('R$')
    setDesconto('')
    setPagamentos([emptyPayment(todayISO())])
    setNatureza('')
    setNaturezaLivre('')
    setObservacoes('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, nextNumber])

  const handleSelecionarServico = (idx: number, svc: ServicoOption | null) => {
    setItens((prev) =>
      prev.map((x, i) =>
        i === idx
          ? svc
            ? {
                ...x,
                productId: svc.id,
                descricao: svc.name,
                valorUnit: Number(svc.price) || 0,
              }
            : { ...x, productId: '' }
          : x,
      ),
    )
    // Sem "Detalhar itens", o total da venda vem de valorVenda: espelha o preço
    // e a descrição do campo recebe o nome do serviço (brl-safe: price pode
    // vir null do PocketBase).
    if (!detalharItens) {
      setValorVenda(svc ? String(Number(svc.price) || 0) : '')
      setDescServico(svc ? svc.name : '')
      setServicoSelecionadoId(svc ? svc.id : '')
    }
  }

  const handleServicoSalvo = async (record: unknown) => {
    const rec = (record ?? {}) as { id?: string; name?: string; price?: number }
    const lista = await reloadServicos()
    setCadastroOpen(false)
    const idx = pendingIdx ?? 0
    if (rec.id) {
      const novo: ServicoOption = {
        id: rec.id,
        name: String(rec.name ?? ''),
        price: Number(rec.price) || 0,
      }
      handleSelecionarServico(idx, lista.some((s) => s.id === novo.id) ? novo : (lista[0] ?? novo))
    }
    setPendingIdx(null)
    toast({
      title: 'Serviço cadastrado!',
      description: 'Ele já está selecionado no item da venda.',
      className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    })
  }

  // ------- cálculos -------
  const totalItens = useMemo(() => {
    if (!detalharItens) return Number(valorVenda) || 0
    return itens.reduce((sum, it) => sum + (Number(it.qtd) || 0) * (Number(it.valorUnit) || 0), 0)
  }, [detalharItens, itens, valorVenda])

  const descontoValor = useMemo(() => {
    const v = Number(desconto) || 0
    return descontoTipo === '%' ? (totalItens * v) / 100 : v
  }, [desconto, descontoTipo, totalItens])

  const totalLiquido = useMemo(
    () => Math.round((totalItens - descontoValor) * 100) / 100,
    [totalItens, descontoValor],
  )

  // ------- salvamento -------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveError(null)
    setSaving(true)
    try {
      // "Salvar e criar nova venda" envia um submitter com name=createNew;
      // o botão Salvar comum submete o form sem submitter.
      const createNew = (e.nativeEvent as SubmitEvent).submitter?.name === 'createNew'
      const parcelaUnica = pagamentos[0]
      const parcelado = parcelaUnica.condicao === 'Parcelado'
      const temCliente = !!clienteId
      const descVenda = `Venda ${numeroVenda} — ${descServico || 'Serviço'}`
      // Persistência das informações fiscais da venda (natureza de operação e
      // observações complementares) — usadas como default na emissão da NFS-e.
      const fiscalExtras = {
        natureza_operacao:
          natureza === 'Outro' ? naturezaLivre || 'Venda de serviço' : natureza || undefined,
        observacoes_fiscais: observacoes || undefined,
      }

      // Orçamento é gravado com status 'Orçamento' e NÃO gera título a receber.
      const statusFinal = tipoVenda === 'Orçamento' ? 'Orçamento' : situacao
      // 1) venda (numeração automática vem do hook on_sale_create_number)
      const sale = await pb.collection('sales').create(
        withCompany({
          total: totalLiquido,
          payment_method: parcelaUnica.forma || 'Dinheiro',
          status: statusFinal,
          user_id: user?.id,
          seller_id: vendedorId || undefined,
          ...fiscalExtras,
        }),
      )

      // 2) itens — venda de serviço NUNCA baixa estoque (item_kind='servico';
      //    hook on_sale_item_stock ignora estoque para serviço). O item
      //    selecionado no combo (fora do modo detalhado) também é gravado, para
      //    manter o vínculo com o catálogo (product_id) e o preço escolhido.
      const linhasParaGravar: ItemLinha[] = detalharItens
        ? itens
        : [
            {
              descricao: descServico,
              qtd: 1,
              valorUnit: Number(valorVenda) || 0,
              productId: servicoSelecionadoId || undefined,
            },
          ]
      {
        for (const it of linhasParaGravar) {
          if (!it.descricao && !it.valorUnit) continue
          await pb.collection('sale_items').create(
            withCompany({
              sale_id: sale.id,
              user_id: user?.id,
              item_kind: tipo === 'produto' ? 'produto' : 'servico',
              product_id: it.productId || undefined,
              quantity: Number(it.qtd) || 1,
              unit_price: Number(it.valorUnit) || 0,
              total_price:
                Math.round((Number(it.qtd) || 1) * (Number(it.valorUnit) || 0) * 100) / 100,
            }),
          )
        }
      }

      // 3) título(s) a receber — só quando a venda NÃO é Cancelada
      const parcelasUsadas: Parcela[] =
        parcelado && parcelaUnica.parcelas.length > 0
          ? parcelaUnica.parcelas
          : [{ numero: 1, vencimento: parcelaUnica.vencimento, valor: totalLiquido }]
      if (statusFinal !== 'Orçamento' && situacao !== 'Cancelado') {
        if (!parcelado) {
          // À vista: título nasce "Recebido" (o hook on_title_settlement cria a
          // bank_transaction e o saldo sobe — nunca mexemos no saldo aqui).
          await pb.collection('accounts_receivable').create(
            withCompany({
              user_id: user?.id,
              sale_id: sale.id,
              customer_id: temCliente ? clienteId : undefined,
              description: descVenda,
              amount: totalLiquido,
              due_date: dataVenda,
              competence_date: dataVenda,
              status: 'Recebido',
              receipt_date: dataVenda,
              bank_account_id: parcelaUnica.contaId || undefined,
              category_id: categoriaId || undefined,
            }),
          )
        } else {
          // Parcelado: N títulos Pendentes com os vencimentos das parcelas.
          const totalParcelas = parcelasUsadas.length
          for (let i = 0; i < totalParcelas; i++) {
            const p = parcelasUsadas[i]
            await pb.collection('accounts_receivable').create(
              withCompany({
                user_id: user?.id,
                sale_id: sale.id,
                customer_id: temCliente ? clienteId : undefined,
                description: `${descVenda} (${i + 1}/${totalParcelas})`,
                amount: Number(p.valor) || 0,
                due_date: p.vencimento,
                competence_date: p.vencimento,
                status: 'Pendente',
                category_id: categoriaId || undefined,
              }),
            )
          }
        }
      }

      setSaveError(null)
      toast({
        title:
          statusFinal === 'Orçamento'
            ? 'Orçamento salvo! (não gera título a receber)'
            : 'Venda salva!',
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
      onOpenChange(false)
      onSaved?.()
      if (createNew) {
        // Salvar e criar nova venda: reabre o formulário limpo, já com o
        // próximo número da sequência.
        setTimeout(() => onOpenChange(true), 100)
      }
    } catch (err: any) {
      // Erro do servidor (400) vira painel persistente SaveErrorPanel — o
      // modal permanece aberto com os dados preenchidos (padrão do ERP).
      setSaveError(err ?? new Error('Falha ao salvar a venda.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (!o) setConfirmCancel(true)
          else onOpenChange(o)
        }}
      >
        <DialogContent className="sm:max-w-4xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Nova venda {numeroVenda || nextNumber}{' '}
              <span className="text-sm text-muted-foreground">~ {tipoLabel}</span>
            </DialogTitle>
          </DialogHeader>

          {saveError && <SaveErrorPanel error={saveError} title="Falha ao salvar a venda" />}

          <form id="nova-venda-form" onSubmit={handleSubmit} className="space-y-4">
            {/* ------- Informações ------- */}
            <fieldset className="border rounded-lg p-4 space-y-3">
              <legend className="px-2 text-sm font-medium">Informações</legend>
              <div className="flex flex-wrap gap-4">
                <div className="space-y-1">
                  <Label>Tipo da venda</Label>
                  <div className="flex rounded-md border overflow-hidden w-fit">
                    {(['Orçamento', 'Venda avulsa', 'Venda recorrente'] as const).map((t, i) => {
                      const disabled = t === 'Venda recorrente'
                      const active = tipoVenda === t
                      return (
                        <button
                          key={t}
                          type="button"
                          disabled={disabled}
                          onClick={() => !disabled && setTipoVenda(t)}
                          title={disabled ? 'Em breve' : undefined}
                          className={cn(
                            'px-3 py-2 text-sm whitespace-nowrap transition-colors',
                            i > 0 && 'border-l',
                            disabled
                              ? 'cursor-not-allowed bg-muted/40 text-muted-foreground'
                              : active
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white hover:bg-muted',
                          )}
                        >
                          {t === 'Venda recorrente' ? 'Venda recorrente (contrato)' : t}
                        </button>
                      )
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Orçamento não gera título a receber nem movimentação bancária.
                  </p>
                </div>
                <div className="space-y-1 min-w-48">
                  <Label>
                    Situação da negociação <span className="text-rose-500">*</span>
                  </Label>
                  <Select value={situacao} onValueChange={setSituacao}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SITUACOES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 items-end">
                <div className="space-y-1 w-36">
                  <Label>
                    Número da venda <span className="text-rose-500">*</span>
                  </Label>
                  <div className="flex gap-1">
                    <Input value={numeroVenda} onChange={(e) => setNumeroVenda(e.target.value)} />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={reloadNextNumber}
                      disabled={reloadingNumber}
                    >
                      {reloadingNumber ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4 text-[#024756]" />
                      )}
                    </Button>
                  </div>
                </div>
                <div className="space-y-1 min-w-56 flex-1">
                  <Label>
                    Cliente <span className="text-rose-500">*</span>
                  </Label>
                  <Select
                    value={clienteId}
                    onValueChange={(v) => {
                      if (v === '__novo__') {
                        setClienteId('')
                        setNovoClienteNome(' ')
                      } else {
                        setClienteId(v)
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__novo__">＋ Digitar novo cliente</SelectItem>
                      {customers.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {novoCliente && (
                    <Input
                      placeholder="Nome do novo cliente..."
                      value={novoClienteNome}
                      onChange={(e) => setNovoClienteNome(e.target.value)}
                      onBlur={async () => {
                        if (!novoClienteNome.trim()) return
                        try {
                          const c = await createCustomer({
                            name: novoClienteNome.trim(),
                            status: 'Ativo',
                          })
                          setClienteId(c.id)
                          toast({ title: 'Cliente criado', description: novoClienteNome.trim() })
                        } catch {
                          toast({ title: 'Erro ao criar cliente', variant: 'destructive' })
                        }
                      }}
                    />
                  )}
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button type="button" variant="outline" disabled className="mb-0.5">
                        <Search className="h-4 w-4 mr-1" /> Consultar cliente no Serasa
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Integração externa — em breve</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <div className="space-y-1 w-44">
                  <Label>
                    Data de venda <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    type="date"
                    value={dataVenda}
                    onChange={(e) => setDataVenda(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 items-end">
                <div className="space-y-1 min-w-56 flex-1">
                  <Label>
                    Categoria financeira <span className="text-rose-500">*</span>
                  </Label>
                  <Select value={categoriaId} onValueChange={setCategoriaId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Vendas de Serviços" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1 min-w-56 flex-1">
                  <Label>Centro de custo</Label>
                  <Select
                    value={centroCustoId || 'none'}
                    onValueChange={(v) => setCentroCustoId(v === 'none' ? '' : v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Contabilidade" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum</SelectItem>
                      {costCenters.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1 min-w-56 flex-1">
                  <Label>Vendedor responsável</Label>
                  <Select
                    value={vendedorId || 'none'}
                    onValueChange={(v) => setVendedorId(v === 'none' ? '' : v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione (opcional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum</SelectItem>
                      {sellers.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </fieldset>

            {/* ------- Itens ------- */}
            <fieldset className="border rounded-lg p-4 space-y-3">
              <legend className="px-2 text-sm font-medium">Itens</legend>
              <div className="flex items-center gap-2">
                <Switch
                  checked={detalharItens}
                  onCheckedChange={setDetalharItens}
                  id="detalhar-itens"
                />
                <Label htmlFor="detalhar-itens">Detalhar itens</Label>
              </div>

              {!detalharItens ? (
                <div className="flex flex-wrap gap-4">
                  <div className="space-y-1 flex-1 min-w-64">
                    <Label>
                      Descrição do Serviço <span className="text-rose-500">*</span>
                    </Label>
                    <ServicoCatalogoCombo
                      id="desc-servico"
                      value={descServico}
                      onChange={setDescServico}
                      servicos={servicos}
                      onSelectServico={(svc) => handleSelecionarServico(0, svc)}
                      onCadastrarNovo={() => {
                        setPendingIdx(0)
                        setCadastroOpen(true)
                      }}
                    />
                  </div>
                  <div className="space-y-1 w-44">
                    <Label>
                      Valor da venda <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={valorVenda}
                      onChange={(e) => setValorVenda(e.target.value)}
                      placeholder="R$"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="border rounded-md overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-60">Item do catálogo</TableHead>
                          <TableHead>Descrição</TableHead>
                          <TableHead className="w-24">Qtd</TableHead>
                          <TableHead className="w-36">Valor unitário</TableHead>
                          <TableHead className="w-36 text-right">Subtotal</TableHead>
                          <TableHead className="w-10" />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {itens.map((it, idx) => (
                          <TableRow key={idx}>
                            <TableCell>
                              <Select
                                value={it.productId || '__outro__'}
                                onValueChange={(v) =>
                                  handleSelecionarServico(
                                    idx,
                                    v === '__outro__'
                                      ? null
                                      : (servicos.find((s) => s.id === v) ?? null),
                                  )
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecione" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="__outro__">＋ Criar novo item</SelectItem>
                                  {servicos.map((s) => (
                                    <SelectItem key={s.id} value={s.id}>
                                      {s.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell>
                              <Input
                                value={it.descricao}
                                onChange={(e) =>
                                  setItens((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, descricao: e.target.value } : x,
                                    ),
                                  )
                                }
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min="1"
                                value={it.qtd}
                                onChange={(e) =>
                                  setItens((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, qtd: Number(e.target.value) } : x,
                                    ),
                                  )
                                }
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={it.valorUnit}
                                onChange={(e) =>
                                  setItens((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, valorUnit: Number(e.target.value) } : x,
                                    ),
                                  )
                                }
                              />
                            </TableCell>
                            <TableCell className="text-right">
                              {brl((Number(it.qtd) || 0) * (Number(it.valorUnit) || 0))}
                            </TableCell>
                            <TableCell>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="text-rose-500"
                                onClick={() => setItens((prev) => prev.filter((_, i) => i !== idx))}
                                disabled={itens.length <= 1}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setItens((prev) => [...prev, { descricao: '', qtd: 1, valorUnit: 0 }])
                    }
                  >
                    <Plus className="h-4 w-4 mr-1" /> Adicionar item
                  </Button>
                </div>
              )}
            </fieldset>

            {/* ------- Valor ------- */}
            <fieldset className="border rounded-lg p-4 space-y-3">
              <legend className="px-2 text-sm font-medium">Valor</legend>
              <div className="flex flex-wrap items-end gap-4">
                <div className="space-y-1">
                  <Label>Desconto</Label>
                  <div className="flex">
                    <Button
                      type="button"
                      variant={descontoTipo === 'R$' ? 'default' : 'outline'}
                      className={
                        descontoTipo === 'R$'
                          ? 'rounded-r-none bg-emerald-600 hover:bg-emerald-700'
                          : 'rounded-r-none'
                      }
                      onClick={() => setDescontoTipo('R$')}
                    >
                      R$
                    </Button>
                    <Button
                      type="button"
                      variant={descontoTipo === '%' ? 'default' : 'outline'}
                      className={
                        descontoTipo === '%'
                          ? 'rounded-l-none bg-emerald-600 hover:bg-emerald-700'
                          : 'rounded-l-none -ml-px'
                      }
                      onClick={() => setDescontoTipo('%')}
                    >
                      %
                    </Button>
                  </div>
                </div>
                <div className="space-y-1 w-36">
                  <div className="flex">
                    <span className="inline-flex items-center px-2 border rounded-l-md bg-muted text-sm">
                      R$
                    </span>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={desconto}
                      onChange={(e) => setDesconto(e.target.value)}
                      placeholder="0,00"
                      className="rounded-l-none"
                    />
                  </div>
                </div>
                <div className="flex-1 min-w-72 border rounded-md px-4 py-3 flex flex-wrap items-center justify-end gap-x-6 gap-y-2 text-sm">
                  <div>
                    <div className="font-medium">Total da Venda</div>
                    <div className="text-right text-muted-foreground">
                      {detalharItens ? `Itens (R$) ${brl(totalItens)}` : brl(totalItens)}
                    </div>
                  </div>
                  <span className="text-muted-foreground">−</span>
                  <div>
                    <div className="text-muted-foreground">Desconto (R$)</div>
                    <div className="text-right text-rose-600">{brl(descontoValor)}</div>
                  </div>
                  <span className="text-muted-foreground">=</span>
                  <div>
                    <div className="text-muted-foreground">Total líquido (R$)</div>
                    <div className="text-right font-medium">{brl(totalLiquido)}</div>
                  </div>
                </div>
              </div>
            </fieldset>

            {/* ------- Informações de pagamento ------- */}
            <Accordion type="single" collapsible defaultValue="pagamento">
              <AccordionItem value="pagamento">
                <AccordionTrigger className="px-4 border rounded-lg bg-muted/30 no-underline hover:no-underline">
                  Informações de pagamento
                </AccordionTrigger>
                <AccordionContent className="pt-3">
                  {pagamentos.map((pg, idx) => (
                    <div
                      key={idx}
                      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 py-2 border-b last:border-0"
                    >
                      <div className="space-y-1">
                        <Label>Forma de pagamento</Label>
                        <Select
                          value={pg.forma}
                          onValueChange={(v) =>
                            setPagamentos((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, forma: v } : x)),
                            )
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            {FORMAS_PAGTO.map((f) => (
                              <SelectItem key={f} value={f}>
                                {f}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label>Conta de recebimento</Label>
                        <Select
                          value={pg.contaId}
                          onValueChange={(v) =>
                            setPagamentos((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, contaId: v === 'none' ? '' : v } : x,
                              ),
                            )
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhuma</SelectItem>
                            {bankAccounts.map((b) => (
                              <SelectItem key={b.id} value={b.id}>
                                {b.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label>Percentual</Label>
                        <Input value={percentualTexto(pg)} readOnly className="bg-muted/40" />
                      </div>
                      <div className="space-y-1">
                        <Label>Valor a receber</Label>
                        <Input value={brl(totalLiquido)} readOnly className="bg-muted/40" />
                      </div>
                      <div className="space-y-1">
                        <Label>
                          Condição de pagamento <span className="text-rose-500">*</span>
                        </Label>
                        <Select
                          value={pg.condicao}
                          onValueChange={(v) =>
                            setPagamentos((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, condicao: v } : x)),
                            )
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="À vista">À vista</SelectItem>
                            <SelectItem value="Parcelado">Parcelado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label>
                          Vencimento <span className="text-rose-500">*</span>
                        </Label>
                        <div className="flex gap-1">
                          <Input
                            type="date"
                            value={pg.vencimento}
                            onChange={(e) =>
                              setPagamentos((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, vencimento: e.target.value } : x,
                                ),
                              )
                            }
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setParcelasDialog(true)}
                            disabled={pg.condicao !== 'Parcelado'}
                          >
                            Editar parcelas
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            {/* ------- Informações fiscais ------- */}
            <Accordion type="single" collapsible>
              <AccordionItem value="fiscal">
                <AccordionTrigger className="px-4 border rounded-lg bg-muted/30 no-underline hover:no-underline">
                  Informações fiscais
                </AccordionTrigger>
                <AccordionContent className="pt-3">
                  <div className="space-y-1 max-w-md">
                    <Label>
                      Natureza de operação <span className="text-rose-500">*</span>
                    </Label>
                    <Select value={natureza} onValueChange={setNatureza}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {NATUREZAS_OPERACAO.map((n) => (
                          <SelectItem key={n} value={n}>
                            {n}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {natureza === 'Outro' && (
                      <Input
                        value={naturezaLivre}
                        onChange={(e) => setNaturezaLivre(e.target.value)}
                        placeholder="Descreva a natureza da operação"
                        className="mt-2"
                      />
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            {/* ------- Observações complementares da nota fiscal ------- */}
            <Accordion type="single" collapsible>
              <AccordionItem value="obs">
                <AccordionTrigger className="px-4 border rounded-lg bg-muted/30 no-underline hover:no-underline">
                  Observações complementares da nota fiscal
                </AccordionTrigger>
                <AccordionContent className="pt-3">
                  <Textarea
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    rows={3}
                    placeholder="Observações que serão reaproveitadas na NFS-e"
                  />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </form>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmCancel(true)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <div className="flex">
              <Button
                type="submit"
                form="nova-venda-form"
                className="rounded-r-none bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={saving}
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null} Salvar
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    className="rounded-l-none border-l border-emerald-700 bg-emerald-600 hover:bg-emerald-700 text-white px-2"
                    disabled={saving}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={(e) => {
                      e.preventDefault()
                      const form = document.getElementById(
                        'nova-venda-form',
                      ) as HTMLFormElement | null
                      if (form) {
                        const submitter = document.createElement('button')
                        submitter.type = 'submit'
                        submitter.name = 'createNew'
                        form.requestSubmit(submitter)
                      }
                    }}
                  >
                    Salvar e criar nova venda
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {cadastroOpen && (
        <NovoProdutoModal
          onSave={onSaveNovoServico}
          kind="servico"
          open={cadastroOpen}
          onOpenChange={setCadastroOpen}
          onSaved={handleServicoSalvo}
        />
      )}

      <ParcelasEditorDialog
        open={parcelasDialog}
        onOpenChange={setParcelasDialog}
        total={totalLiquido}
        baseDate={pagamentos[0]?.vencimento || todayISO()}
        onConfirm={(ps) =>
          setPagamentos((prev) => prev.map((x, i) => (i === 0 ? { ...x, parcelas: ps } : x)))
        }
      />

      <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Descartar venda?</AlertDialogTitle>
            <AlertDialogDescription>
              Há dados preenchidos no formulário. Ao cancelar, nada é salvo e o formulário fecha.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continuar editando</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 hover:bg-rose-700 text-white"
              onClick={() => {
                setConfirmCancel(false)
                onOpenChange(false)
              }}
            >
              Descartar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export function NovaVendaServicoModal({
  open,
  onOpenChange,
  tipo = 'servico',
  modo = 'venda',
  onSaved,
}: Props) {
  const { user } = useAuth()
  const [nextNumber, setNextNumber] = useState(1)
  const [reloadingNumber, setReloadingNumber] = useState(false)
  const [customers, setCustomers] = useState<CustomerOption[]>([])
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [costCenters, setCostCenters] = useState<CategoryOption[]>([])
  const [sellers, setSellers] = useState<SellerOption[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccountOption[]>([])
  const [servicos, setServicos] = useState<ServicoOption[]>([])
  const { toast } = useToast()
  const { user: userTop } = useAuth()

  // Catálogo do combo Itens: somente item_kind='servico', escopo ESTRICTO da
  // empresa do usuário logado (legado company="" nunca aparece).
  const reloadServicos = useCallback(async (): Promise<ServicoOption[]> => {
    try {
      const res = await pb.collection('products').getList(1, 200, {
        filter: strictCompanyFilter("item_kind = 'servico'"),
        sort: 'name',
      })
      const resRows: any[] = Array.isArray(res)
        ? res
        : Array.isArray((res as any)?.items)
          ? (res as any).items
          : []
      const lista = resRows.map((p: any) => ({
        id: p.id,
        name: String(p.name ?? ''),
        price: Number(p.price) || 0,
      }))
      setServicos(lista)
      return lista
    } catch {
      return []
    }
  }, [])

  // Gravação do serviço criado a partir da venda (mesmo fluxo de /cadastros/servicos).
  const onSaveNovoServico = useCallback(
    async (data: any) => {
      const fiscal = (data && typeof data === 'object' ? (data as any).fiscal : null) ?? {}
      return await pb.collection('products').create(
        withCompany({
          user_id: userTop?.id,
          sku: data.sku || `SRV-${Math.floor(Math.random() * 1000)}`,
          name: data.nome,
          stock: 0,
          cost_price: data.costPrice || 0,
          price: data.preco || 0,
          ncm: '',
          description: data.ean || '',
          unit_of_measure: data.um || 'UN',
          status: data.status || 'Ativo',
          item_kind: 'servico',
          ...(fiscalFieldsOfService(fiscal) || {}),
        }),
      )
    },
    [userTop?.id],
  )

  const reloadNextNumber = async () => {
    setReloadingNumber(true)
    try {
      const sales = await getSales()
      const mine = sales.filter((s) => s.user_id === user?.id)
      const maxNum = mine.reduce((max, s) => Math.max(max, Number(s.number) || 0), 0)
      setNextNumber(maxNum + 1)
    } catch {
      // mantém o valor atual
    } finally {
      setReloadingNumber(false)
    }
  }

  useEffect(() => {
    if (!open) return
    reloadNextNumber()
    getCustomers()
      .then((cs) => setCustomers(cs.map((c) => ({ id: c.id, name: c.name }))))
      .catch(() => {})
    getBankAccounts()
      .then((bs) => setBankAccounts(bs.map((b) => ({ id: b.id, name: b.name }))))
      .catch(() => {})
    // Catálogo para "Detalhar itens": somente itens do tipo pedido (serviço
    // para vendas de serviço, produto para vendas de produto) — nunca kind=.
    pb.collection('products')
      .getList(1, 200, {
        filter: withCompanyFilter(
          tipo === 'produto' ? "item_kind='produto'" : "item_kind='servico'",
        ),
        sort: 'name',
      })
      .then((res) =>
        setServicos(
          (Array.isArray(res) ? res : ((res as any)?.items ?? [])).map((p: any) => ({
            id: p.id,
            name: p.name,
            price: Number(p.price) || 0,
          })),
        ),
      )
      .catch(() => {})
    reloadServicos()
    pb.collection('financial_categories')
      .getFullList({ sort: 'name', filter: strictCompanyFilter() })
      .then((cs) => {
        const receitas = cs.filter((c) => c.type === 'Receita')
        // "Centro de custo" não existe como módulo no banco — usamos as
        // categorias de Receita raiz como agrupadores provisórios.
        setCategories(receitas.map((c) => ({ id: c.id, name: c.name, parent_id: c.parent_id })))
        setCostCenters(
          cs
            .filter((c) => c.type === 'Receita' && !c.parent_id)
            .map((c) => ({ id: c.id, name: c.name })),
        )
      })
      .catch(() => {})
    pb.collection('sellers')
      .getFullList({ sort: 'name', filter: withCompanyFilter() })
      .then((ss) => setSellers(ss.map((s) => ({ id: s.id, name: s.name }))))
      .catch(() => {})
  }, [open])

  return (
    <NovaVendaFormContent
      tipo={tipo}
      modo={modo}
      open={open}
      onOpenChange={onOpenChange}
      onSaved={onSaved}
      nextNumber={nextNumber}
      reloadNextNumber={reloadNextNumber}
      reloadingNumber={reloadingNumber}
      customers={customers}
      categories={categories}
      costCenters={costCenters}
      sellers={sellers}
      bankAccounts={bankAccounts}
      servicos={servicos}
      reloadServicos={reloadServicos}
      onSaveNovoServico={onSaveNovoServico}
    />
  )
}
