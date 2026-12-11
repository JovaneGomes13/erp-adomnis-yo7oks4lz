import { useState, useEffect } from 'react'
import {
  Plus,
  MoreHorizontal,
  FileText,
  Check,
  Edit,
  Trash,
  AlertCircle,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import {
  getAccountsReceivable,
  updateAccountReceivable,
  deleteAccountReceivable,
  getBankAccounts,
} from '@/services/financial'
import { useRealtime } from '@/hooks/use-realtime'
import { useAuth } from '@/hooks/use-auth'
import { ContaReceberFormSheet } from '@/components/financeiro/ContaReceberFormSheet'
import { findNoteByReceivableId, getNfseEmitter, type NfseEmitter } from '@/services/nfse'
import NfseForm, { type NfseFromReceivable } from '@/components/notas/NfseForm'
import { servicoFiscalOf } from '@/services/catalog'
import { getSaleItems } from '@/services/sales'
import { Loader2, ScrollText } from 'lucide-react'

export default function ContasReceber() {
  const { toast } = useToast()
  const { user } = useAuth()
  const [receivables, setReceivables] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [bankAccounts, setBankAccounts] = useState<any[]>([])

  const [formModal, setFormModal] = useState<{
    open: boolean
    mode: 'create' | 'edit'
    record?: any
  }>({ open: false, mode: 'create' })
  const [receiveModal, setReceiveModal] = useState<{ open: boolean; record?: any }>({ open: false })
  // Fluxo venda de serviços -> cobrança -> NFS-e: emissão de nota VINCULADA a um
  // título existente (sem criar segundo título).
  const [nfseEmitter, setNfseEmitter] = useState<NfseEmitter | null>(null)
  // Referência a busy usada no DropdownMenuItem — o setter era chamado sem
  // declarar o state (ReferenceError derrubava o clique em "Emitir NFS-e").
  const [nfseCheckBusy, setNfseCheckBusy] = useState(false)
  const [nfseFrom, setNfseFrom] = useState<NfseFromReceivable | null>(null)
  const [nfseOpen, setNfseOpen] = useState(false)
  const [nfseBlockMsg, setNfseBlockMsg] = useState('')

  const loadData = async () => {
    try {
      const data = await getAccountsReceivable()
      setReceivables(data)
      const accs = await getBankAccounts()
      setBankAccounts(accs)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('accounts_receivable', loadData)

  const handleAction = async (id: string, action: 'delete' | 'loss' | 'revert') => {
    try {
      if (action === 'loss') {
        await updateAccountReceivable(id, { status: 'Perda' })
        toast({ title: 'Atualizado', description: 'Registro marcado como perda.' })
      } else if (action === 'revert') {
        // Apenas troca o status: o hook on_receivable_update no backend exclui o
        // lançamento bancário vinculado e o hook on_bank_transaction_balance
        // reverte o saldo da conta — sem ajuste manual aqui.
        await updateAccountReceivable(id, { status: 'Pendente' })
        toast({ title: 'Revertido', description: 'Recebimento estornado e saldo ajustado.' })
      } else {
        if (!confirm('Tem certeza que deseja excluir?')) return
        await deleteAccountReceivable(id)
        toast({ title: 'Excluído', description: 'Registro removido com sucesso.' })
      }
    } catch (e) {
      console.error(e)
    }
  }

  // Ação "Emitir NFS-e" sobre um título Pendente: valida emissor configurado,
  // valida bloqueio de segunda emissão e abre o form pré-preenchido.
  const handleEmitirNfse = async (conta: any) => {
    setNfseCheckBusy(true)
    setNfseBlockMsg('')
    try {
      const emitterCfg = await getNfseEmitter()
      if (!emitterCfg) {
        toast({
          title: 'Emissor não configurado',
          description:
            'Configure os dados do emissor em Notas > NFS-e > Configurações antes de emitir.',
          variant: 'destructive',
        })
        return
      }
      setNfseEmitter(emitterCfg)

      const existing = await findNoteByReceivableId(conta.id)
      if (existing) {
        setNfseBlockMsg(
          `O título "${conta.description}" já possui a NFS-e nº ${existing.number} emitida (${existing.status === 'pronta_para_transmissao' ? 'pronta para transmissão' : existing.status}). Não é permitido emitir outra nota para o mesmo título.`,
        )
        return
      }

      // Serviço da venda vinculada (conta.sale_id -> sale_items -> products): a
      // emissão direta de Contas a Receber herda os MESMOS dados fiscais da
      // emissão pela tela de Vendas de Serviços — códigos (fiscal) e a tabela
      // fiscal_iss_cities que o NfseForm usa em pickIssForService. Sem venda
      // (título avulso) ou sem item de serviço, tudo fica undefined e o form
      // cai no fallback da alíquota do emissor (pickIssForService é null-safe).
      let service: NfseFromReceivable['service'] = undefined
      let issCities: NfseFromReceivable['issCities'] = undefined
      try {
        if (conta.sale_id) {
          const saleItems = await getSaleItems(conta.sale_id)
          const serviceProduct: any = saleItems.find((it) => it.product_id)?.expand?.product_id
          if (serviceProduct) {
            const fiscal = servicoFiscalOf(serviceProduct)
            service = { name: serviceProduct.name || 'Serviço', fiscal }
            issCities = fiscal.iss_cities
          }
        }
      } catch (errFiscal) {
        console.error('Falha ao carregar fiscais do serviço da venda', errFiscal)
      }

      setNfseFrom({
        receivableId: conta.id,
        description: conta.description,
        amount: conta.amount,
        competence: conta.competence_date,
        dueDate: conta.due_date,
        customerName: conta.expand?.customer_id?.name,
        customerDoc: conta.expand?.customer_id?.document || conta.expand?.customer_id?.cpf_cnpj,
        service,
        issCities,
      })
      setNfseOpen(true)
    } catch (err: any) {
      toast({
        title: 'Erro',
        description: err?.message || 'Falha ao abrir a emissão.',
        variant: 'destructive',
      })
    } finally {
      setNfseCheckBusy(false)
    }
  }

  const handleReceiveSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!receiveModal.record) return
    const fd = new FormData(e.currentTarget)
    const bank_account_id = fd.get('bank_account_id') as string
    const receipt_date = fd.get('receipt_date') as string

    try {
      // Apenas baixa o título: o hook on_receivable_update no backend cria o
      // lançamento bancário na data informada (receipt_date) e o hook
      // on_bank_transaction_balance atualiza o saldo da conta — sem
      // criar/atualizar manualmente aqui.
      await updateAccountReceivable(receiveModal.record.id, {
        status: 'Recebido',
        bank_account_id,
        receipt_date: receipt_date ? receipt_date + ' 12:00:00.000Z' : undefined,
      })
      toast({
        title: 'Recebido',
        description: 'Baixa realizada e saldo atualizado.',
        className: 'bg-emerald-50 border-emerald-200',
      })
      setReceiveModal({ open: false })
      loadData()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const getStatusBadge = (status: string) => {
    if (status === 'Recebido')
      return (
        <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white border-transparent">
          Recebido
        </Badge>
      )
    if (status === 'Cancelado') return <Badge variant="secondary">Cancelado</Badge>
    if (status === 'Perda')
      return (
        <Badge className="bg-slate-800 hover:bg-slate-900 text-white border-transparent">
          Perda
        </Badge>
      )
    return (
      <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-transparent">
        Pendente
      </Badge>
    )
  }

  const filtered = receivables.filter(
    (r) =>
      r.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.expand?.customer_id?.name?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Contas a Receber</h1>
          <p className="text-muted-foreground">Gerencie as entradas e faturamentos.</p>
        </div>
        <Button
          onClick={() => setFormModal({ open: true, mode: 'create' })}
          className="bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          <Plus className="mr-2 h-4 w-4" /> Nova Venda / Receita
        </Button>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          <div className="flex items-center gap-4 p-4 border-b border-[#e6e6e6] bg-[#fdfdfd]">
            <Input
              placeholder="Buscar por descrição ou cliente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm border-[#e6e6e6]"
            />
          </div>
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Descrição / Cliente</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((conta) => (
                <TableRow
                  key={conta.id}
                  className={conta.status === 'Recebido' ? 'opacity-80' : ''}
                >
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span>{conta.description}</span>
                      <span className="text-xs text-muted-foreground font-normal">
                        {conta.expand?.category_id?.name}{' '}
                        {conta.expand?.customer_id ? `• ${conta.expand.customer_id.name}` : ''}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {new Date(conta.due_date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                  </TableCell>
                  <TableCell className="text-right font-medium text-emerald-600">
                    R${' '}
                    {(Number(conta.amount) || 0).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                    })}
                  </TableCell>
                  <TableCell>{getStatusBadge(conta.status)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {conta.status === 'Pendente' && (
                          <>
                            <DropdownMenuItem
                              onClick={() => handleEmitirNfse(conta)}
                              disabled={nfseCheckBusy}
                            >
                              <ScrollText className="w-4 h-4 mr-2 text-[#024756]" /> Emitir NFS-e
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                toast({
                                  title: 'Cobrança gerada',
                                  description: 'Link de cobrança copiado.',
                                })
                              }
                            >
                              <FileText className="w-4 h-4 mr-2" /> Gerar cobrança
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setReceiveModal({ open: true, record: conta })}
                            >
                              <Check className="w-4 h-4 mr-2 text-emerald-600" /> Informar
                              recebimento
                            </DropdownMenuItem>
                          </>
                        )}
                        {/* Venda à vista gera título já Recebido — o usuário
                            precisa poder emitir a NFS-e dele também. */}
                        {conta.status === 'Recebido' && (
                          <DropdownMenuItem
                            onClick={() => handleEmitirNfse(conta)}
                            disabled={nfseCheckBusy}
                          >
                            <ScrollText className="w-4 h-4 mr-2 text-[#024756]" /> Emitir NFS-e
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          onClick={() => setFormModal({ open: true, mode: 'edit', record: conta })}
                        >
                          <Edit className="w-4 h-4 mr-2" /> Editar lançamento
                        </DropdownMenuItem>
                        {conta.status === 'Pendente' && (
                          <DropdownMenuItem onClick={() => handleAction(conta.id, 'loss')}>
                            <AlertCircle className="w-4 h-4 mr-2 text-amber-600" /> Marcar como
                            perda
                          </DropdownMenuItem>
                        )}
                        {conta.status === 'Recebido' && (
                          <DropdownMenuItem onClick={() => handleAction(conta.id, 'revert')}>
                            <RotateCcw className="w-4 h-4 mr-2" /> Reverter recebimento
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleAction(conta.id, 'delete')}
                          className="text-rose-600"
                        >
                          <Trash className="w-4 h-4 mr-2" /> Excluir lançamento
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                    Nenhuma conta a receber encontrada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ContaReceberFormSheet
        modal={formModal}
        onClose={() => setFormModal({ open: false, mode: 'create' })}
        onSuccess={() => {
          setFormModal({ open: false, mode: 'create' })
          loadData()
        }}
        toast={toast}
      />

      {/* Emissão de NFS-e vinculada ao título (fluxo venda -> cobrança -> NFS-e) */}
      <Dialog open={nfseOpen} onOpenChange={setNfseOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Emitir NFS-e para o título</DialogTitle>
          </DialogHeader>
          {nfseEmitter && nfseFrom && (
            <div className="max-h-[70vh] overflow-y-auto pr-2">
              <NfseForm
                emitter={nfseEmitter}
                fromReceivable={nfseFrom}
                onEmitted={() => {
                  setNfseOpen(false)
                  loadData()
                }}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Bloqueio: título que já tem nota vinculada */}
      <Dialog open={!!nfseBlockMsg} onOpenChange={(o) => !o && setNfseBlockMsg('')}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>NFS-e já emitida para este título</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{nfseBlockMsg}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNfseBlockMsg('')}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={receiveModal.open} onOpenChange={(o) => !o && setReceiveModal({ open: false })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Informar Recebimento</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReceiveSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Data de Recebimento</Label>
              <Input
                name="receipt_date"
                type="date"
                required
                defaultValue={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div className="space-y-2">
              <Label>Conta Bancária / Caixa</Label>
              <Select name="bank_account_id" required>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name} (R$ {a.current_balance.toLocaleString('pt-BR')})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                Confirmar Baixa
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
