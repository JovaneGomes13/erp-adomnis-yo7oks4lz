import { useState, useMemo } from 'react'
import { Plus, ArrowRightLeft } from 'lucide-react'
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { CHART_OF_ACCOUNTS } from '@/stores/useFinancialStore'
import { formatDate } from '@/stores/main'

export function NovaMovimentacaoModal({ onSave }: { onSave: (data: any) => void }) {
  const [open, setOpen] = useState(false)
  const [movementType, setMovementType] = useState<string>('')
  const [accountId, setAccountId] = useState<string>('')

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setMovementType('')
      setAccountId('')
    }
    setOpen(newOpen)
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const val = parseFloat(formData.get('val') as string)

    if (val <= 0) return // Safety lock

    const dateObj = new Date(formData.get('date') as string)

    let accountName = ''
    CHART_OF_ACCOUNTS.forEach((group) => {
      group.accounts.forEach((acc) => {
        if (acc.id === accountId) accountName = acc.name
      })
    })

    onSave({
      id: Date.now(),
      date: formatDate(dateObj),
      desc: formData.get('desc'),
      accountId,
      accountName,
      method: formData.get('method') || 'Dinheiro',
      val,
      type: movementType,
      status: formData.get('status'),
    })
    handleOpenChange(false)
  }

  const filteredAccounts = useMemo(() => {
    if (!movementType) return []
    return CHART_OF_ACCOUNTS.map((group) => ({
      ...group,
      accounts: group.accounts.filter((acc) => acc.type === movementType || acc.type === 'both'),
    })).filter((group) => group.accounts.length > 0)
  }, [movementType])

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="bg-[#024756] text-white hover:bg-[#024756]/90 shadow-sm">
          <Plus className="mr-2 h-4 w-4" /> Nova Movimentação
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] border-[#e6e6e6]">
        <DialogHeader>
          <DialogTitle className="text-[#024756] flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5" /> Nova Movimentação de Caixa
          </DialogTitle>
          <DialogDescription>
            Registre uma entrada ou saída no fluxo com classificação contábil.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Data e Hora</Label>
              <Input
                name="date"
                type="datetime-local"
                required
                defaultValue={new Date().toISOString().slice(0, 16)}
                className="border-[#e6e6e6]"
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select name="status" defaultValue="Confirmado" required>
                <SelectTrigger className="border-[#e6e6e6]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Confirmado">Confirmado</SelectItem>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Descrição</Label>
            <Input
              name="desc"
              placeholder="Ex: Reforço de troco..."
              required
              className="border-[#e6e6e6]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo de Movimento</Label>
              <Select
                name="type"
                value={movementType || undefined}
                onValueChange={(val) => {
                  setMovementType(val)
                  setAccountId('')
                }}
                required
              >
                <SelectTrigger className="border-[#e6e6e6]">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in">Entrada (+)</SelectItem>
                  <SelectItem value="out">Saída (-)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Valor (R$)</Label>
              <Input
                name="val"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0,00"
                required
                className="border-[#e6e6e6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Plano de Contas</Label>
              <Select
                name="accountId"
                value={accountId || undefined}
                onValueChange={setAccountId}
                disabled={!movementType}
                required
              >
                <SelectTrigger className="border-[#e6e6e6]">
                  <SelectValue placeholder={movementType ? 'Selecione...' : 'Selecione o tipo'} />
                </SelectTrigger>
                <SelectContent>
                  {filteredAccounts.map((group) => (
                    <SelectGroup key={group.group}>
                      <SelectLabel className="bg-muted/50 py-1 text-xs">{group.group}</SelectLabel>
                      {group.accounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          {acc.id} - {acc.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Forma de Pagamento</Label>
              <Select name="method" defaultValue="Dinheiro">
                <SelectTrigger className="border-[#e6e6e6]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="PIX">PIX</SelectItem>
                  <SelectItem value="Cartão">Cartão</SelectItem>
                  <SelectItem value="-">Não se aplica</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="pt-4 mt-2 border-t border-[#e6e6e6]">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-[#024756] text-white hover:bg-[#024756]/90">
              Salvar Registro
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
