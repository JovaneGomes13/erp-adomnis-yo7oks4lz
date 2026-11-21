import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  getBankAccounts,
  createBankTransaction,
  updateAccountPayable,
  deleteAccountPayable,
} from '@/services/financial'
import { useAuth } from '@/hooks/use-auth'

export function ContasPagarActionModals({ modal, onClose, onSuccess, toast }: any) {
  const { user } = useAuth()
  const [banks, setBanks] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (modal.type === 'pay') {
      getBankAccounts().then(setBanks).catch(console.error)
    }
  }, [modal.type])

  const handlePay = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    try {
      const fd = new FormData(e.currentTarget)
      const bankId = fd.get('bank_account_id') as string
      const date = fd.get('payment_date') as string
      if (bankId) {
        // Apenas registra o lançamento: o hook on_bank_transaction_balance
        // no backend atualiza o saldo da conta — sem ajuste manual aqui.
        await createBankTransaction({
          user_id: user?.id,
          bank_account_id: bankId,
          payable_id: modal.record.id,
          description: `Pagamento: ${modal.record.description}`,
          amount: modal.record.amount,
          date: date + ' 12:00:00.000Z',
          type: 'Saída',
        })
      }
      await updateAccountPayable(modal.record.id, { status: 'Pago', bank_account_id: bankId })
      toast({ title: 'Sucesso', description: 'Pagamento informado com sucesso.' })
      onSuccess()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setLoading(true)
    try {
      await deleteAccountPayable(modal.record.id)
      toast({ title: 'Excluído', description: 'Lançamento removido com sucesso.' })
      onSuccess()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Dialog open={modal.type === 'pay'} onOpenChange={(o) => !o && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Informar Pagamento</DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePay} className="space-y-4">
            <div className="space-y-2">
              <Label>Data do Pagamento</Label>
              <Input
                name="payment_date"
                type="date"
                required
                defaultValue={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div className="space-y-2">
              <Label>Conta Financeira</Label>
              <Select name="bank_account_id" required>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a conta" />
                </SelectTrigger>
                <SelectContent>
                  {banks.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                Confirmar Pagamento
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={modal.type === 'details'} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Detalhes do Lançamento</DialogTitle>
          </DialogHeader>
          {modal.record && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <span className="font-semibold text-muted-foreground">Descrição:</span>
                <span>{modal.record.description}</span>
                <span className="font-semibold text-muted-foreground">Fornecedor:</span>
                <span>{modal.record.expand?.supplier_id?.name || '-'}</span>
                <span className="font-semibold text-muted-foreground">Categoria:</span>
                <span>{modal.record.category || '-'}</span>
                <span className="font-semibold text-muted-foreground">Vencimento:</span>
                <span>
                  {new Date(modal.record.due_date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                </span>
                <span className="font-semibold text-muted-foreground">Valor:</span>
                <span>
                  R$ {modal.record.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
                <span className="font-semibold text-muted-foreground">Status:</span>
                <span>{modal.record.status}</span>
                <span className="font-semibold text-muted-foreground">Ref. XML:</span>
                <span className="break-all">{modal.record.xml_reference || '-'}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={modal.type === 'delete'} onOpenChange={(o) => !o && onClose()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Lançamento</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este lançamento? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={onClose} disabled={loading}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-rose-600 hover:bg-rose-700"
              disabled={loading}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
