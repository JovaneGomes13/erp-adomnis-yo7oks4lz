import { useState, useMemo } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
} from '@/components/ui/sheet'
import { Combobox } from '@/components/ui/combobox'
import { CadastroRapidoModal } from './CadastroRapidoModal'
import useFinancialStore, {
  CHART_OF_ACCOUNTS,
  FORMAS_PAGAMENTO,
  CLIENTES_MOCK_OPTIONS,
  PRODUTOS_MOCK_OPTIONS,
} from '@/stores/useFinancialStore'

export function NovaContaReceberModal({ onSave }: { onSave: (d: any) => void }) {
  const [open, setOpen] = useState(false)
  const [cadastroOpen, setCadastroOpen] = useState(false)
  const [clientes, setClientes] = useState(CLIENTES_MOCK_OPTIONS)
  const [cliente, setCliente] = useState('')
  const [produto, setProduto] = useState('')
  const [condicao, setCondicao] = useState('a_vista')
  const [accountId, setAccountId] = useState('')

  const { financialAccounts } = useFinancialStore()

  const accounts = useMemo(
    () =>
      CHART_OF_ACCOUNTS.map((g) => ({
        ...g,
        accounts: g.accounts.filter((a) => a.type === 'in' || a.type === 'both'),
      })).filter((g) => g.accounts.length > 0),
    [],
  )

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    let accName = ''
    accounts.forEach((g) =>
      g.accounts.forEach((a) => {
        if (a.id === accountId) accName = a.name
      }),
    )

    const prodName = PRODUTOS_MOCK_OPTIONS.find((p) => p.value === produto)?.label || 'Serviço'

    onSave({
      id: Date.now().toString(),
      description: `Venda #${fd.get('numVenda')} - ${prodName}`,
      value: parseFloat(fd.get('value') as string),
      dueDate: condicao === 'a_prazo' ? fd.get('dueDate') : fd.get('saleDate'),
      receiptDate: condicao === 'a_vista' ? fd.get('saleDate') : '',
      accountId,
      accountName: accName,
      status: condicao === 'a_vista' ? 'Recebido' : 'Pendente',
      clienteName: clientes.find((c) => c.value === cliente)?.label,
      vendedor: fd.get('vendedor') as string,
    })
    setOpen(false)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">
            <Plus className="mr-2 h-4 w-4" /> Novo Recebimento
          </Button>
        </SheetTrigger>
        <SheetContent className="sm:max-w-[500px] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Novo Lançamento (Receita)</SheetTitle>
            <SheetDescription>Registre uma nova previsão de entrada financeira.</SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Cliente</Label>
                <Combobox
                  options={clientes}
                  value={cliente}
                  onChange={setCliente}
                  onCreateNew={() => setCadastroOpen(true)}
                  placeholder="Buscar cliente..."
                  createLabel="Cadastrar Novo Cliente"
                />
                <input type="hidden" name="cliente" value={cliente} required />
              </div>
              <div className="space-y-2">
                <Label>Nº da Venda</Label>
                <Input name="numVenda" required placeholder="Ex: 10023" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Vendedor Responsável</Label>
                <Input name="vendedor" required placeholder="Nome do vendedor" />
              </div>
              <div className="space-y-2">
                <Label>Data da Venda</Label>
                <Input name="saleDate" type="date" required />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Descrição do Serviço ou Produto</Label>
              <Combobox
                options={PRODUTOS_MOCK_OPTIONS}
                value={produto}
                onChange={setProduto}
                placeholder="Selecione um item do catálogo..."
              />
              <input type="hidden" name="produto" value={produto} required />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Valor (R$)</Label>
                <Input name="value" type="number" step="0.01" required placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <Label>Condições de Pagamento</Label>
                <Select name="condicao" value={condicao} onValueChange={setCondicao}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="a_vista">À vista</SelectItem>
                    <SelectItem value="a_prazo">A Prazo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {condicao === 'a_prazo' && (
              <div className="space-y-2 animate-in fade-in zoom-in slide-in-from-top-2">
                <Label>Data de Vencimento</Label>
                <Input name="dueDate" type="date" required />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Forma de Pagamento</Label>
                <Select name="formaPagamento" required defaultValue={FORMAS_PAGAMENTO[0]}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FORMAS_PAGAMENTO.map((fp) => (
                      <SelectItem key={fp} value={fp}>
                        {fp}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Conta de Recebimento</Label>
                <Select
                  name="contaPagamento"
                  required
                  defaultValue={financialAccounts[0]?.id || ''}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {financialAccounts.map((cp) => (
                      <SelectItem key={cp.id} value={cp.id}>
                        {cp.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Categoria (Plano de Contas)</Label>
              <Select name="accountId" value={accountId} onValueChange={setAccountId} required>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a classificação..." />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((g) => (
                    <SelectGroup key={g.group}>
                      <SelectLabel className="bg-muted/50 py-1 text-xs">{g.group}</SelectLabel>
                      {g.accounts.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white mt-4"
            >
              Salvar Lançamento
            </Button>
          </form>
        </SheetContent>
      </Sheet>

      <CadastroRapidoModal
        open={cadastroOpen}
        onOpenChange={setCadastroOpen}
        type="cliente"
        onSave={(c) => {
          setClientes((prev) => [...prev, c])
          setCliente(c.value)
        }}
      />
    </>
  )
}
