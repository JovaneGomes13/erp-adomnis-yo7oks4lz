import { useState, useEffect } from 'react'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import {
  createAccountPayable,
  updateAccountPayable,
  createBankTransaction,
} from '@/services/financial'
import { parseNFeXML } from '@/lib/xml-parser'

export function ContaPagarFormSheet({ modal, onClose, onSuccess, toast }: any) {
  const { user } = useAuth()
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [bankAccounts, setBankAccounts] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [xmlData, setXmlData] = useState<any>({})
  const { open, mode, record } = modal

  useEffect(() => {
    if (open) {
      setXmlData({})
      pb.collection('suppliers').getFullList().then(setSuppliers).catch(console.error)
      pb.collection('bank_accounts').getFullList().then(setBankAccounts).catch(console.error)
      pb.collection('financial_categories')
        .getFullList({ filter: "type='Despesa'" })
        .then(setCategories)
        .catch(console.error)
    }
  }, [open])

  // Somente categorias que não são pai de nenhuma outra (Folhas/Nível 3)
  const leafCategories = categories.filter(
    (c) => !categories.some((child) => child.parent_id === c.id),
  )

  const handleXMLUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const parsed = parseNFeXML(text)
    if (parsed) {
      let supplierId = null
      try {
        const existing = await pb
          .collection('suppliers')
          .getFirstListItem(`document="${parsed.emitente.cnpj}"`)
        supplierId = existing.id
      } catch {
        try {
          const newSup = await pb.collection('suppliers').create({
            user_id: user?.id,
            document: parsed.emitente.cnpj,
            name: parsed.emitente.nome,
          })
          supplierId = newSup.id
          setSuppliers((prev) => [...prev, newSup])
        } catch (err) {
          console.error('Erro ao criar fornecedor via XML', err)
        }
      }
      setXmlData({
        supplier_id: supplierId,
        description: `NF ${parsed.invoiceNumber} - ${parsed.emitente.nome}`,
        amount: parsed.totalNF,
        due_date: parsed.cobranca[0]?.dVenc || parsed.issueDate.split('T')[0],
      })
      toast({ title: 'XML Importado', description: 'Dados extraídos com sucesso.' })
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const isPay = (e.nativeEvent as any).submitter?.name === 'pay'
    const status = isPay ? 'Pago' : 'Pendente'

    const compDateRaw = fd.get('competence_date') as string

    const data = {
      user_id: user?.id,
      supplier_id: fd.get('supplier_id') || undefined,
      bank_account_id: fd.get('bank_account_id') || undefined,
      description: fd.get('description'),
      amount: parseFloat(fd.get('amount') as string) || 0,
      due_date: fd.get('due_date') + ' 12:00:00.000Z',
      competence_date: compDateRaw ? compDateRaw + ' 12:00:00.000Z' : '',
      status: mode === 'edit' ? record.status : status,
      category_id: fd.get('category_id') || undefined,
    }

    try {
      let savedRecord
      if (mode === 'edit') {
        savedRecord = await updateAccountPayable(record.id, data)
        toast({ title: 'Atualizado', description: 'Lançamento atualizado com sucesso.' })
      } else {
        savedRecord = await createAccountPayable(data)
        toast({ title: 'Criado', description: 'Novo lançamento registrado com sucesso.' })
      }

      if (isPay && data.bank_account_id && mode !== 'edit') {
        // O saldo da conta é atualizado automaticamente pelo hook
        // on_bank_transaction_balance no backend — sem ajuste manual aqui.
        const bankAcc = bankAccounts.find((b) => b.id === data.bank_account_id)
        if (bankAcc) {
          await createBankTransaction({
            user_id: user?.id,
            bank_account_id: bankAcc.id,
            payable_id: savedRecord.id,
            description: data.description,
            amount: data.amount,
            date: new Date().toISOString(),
            type: 'Saída',
          })
        }
      }
      onSuccess()
    } catch (err: any) {
      toast({ title: 'Erro ao salvar', description: err.message, variant: 'destructive' })
    }
  }

  const defaultDate = xmlData.due_date || (record?.due_date ? record.due_date.split(' ')[0] : '')
  const defaultCompetenceDate = record?.competence_date ? record.competence_date.split(' ')[0] : ''
  const defaultDesc = xmlData.description || record?.description || ''
  const defaultAmount = xmlData.amount || record?.amount || ''
  const defaultSupplier = xmlData.supplier_id || record?.supplier_id || undefined

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[500px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {mode === 'create'
              ? 'Nova Despesa'
              : mode === 'edit'
                ? 'Editar Lançamento'
                : 'Clonar Lançamento'}
          </SheetTitle>
          <SheetDescription>Preencha os dados da obrigação financeira.</SheetDescription>
        </SheetHeader>

        {mode !== 'edit' && (
          <div className="mt-6 mb-2">
            <Button variant="outline" className="w-full relative bg-slate-50 text-slate-700">
              <Upload className="w-4 h-4 mr-2" /> Importar de XML (NFe)
              <input
                type="file"
                accept=".xml"
                onChange={handleXMLUpload}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </Button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>Fornecedor (Opcional)</Label>
            <Select name="supplier_id" defaultValue={defaultSupplier} key={defaultSupplier}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Descrição</Label>
            <Input
              name="description"
              required
              defaultValue={defaultDesc}
              placeholder="Ex: Conta de Luz"
              key={defaultDesc}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Vencimento *</Label>
              <Input
                name="due_date"
                type="date"
                required
                defaultValue={defaultDate}
                key={defaultDate}
              />
            </div>
            <div className="space-y-2">
              <Label>Competência</Label>
              <Input name="competence_date" type="date" defaultValue={defaultCompetenceDate} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Valor (R$) *</Label>
              <Input
                name="amount"
                type="number"
                step="0.01"
                required
                defaultValue={defaultAmount}
                placeholder="0.00"
                key={defaultAmount}
              />
            </div>
            <div className="space-y-2">
              <Label>Categoria Analítica *</Label>
              <Select
                name="category_id"
                defaultValue={record?.category_id || undefined}
                key={record?.category_id || 'new'}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {leafCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Conta de Pagamento (Provisão)</Label>
            <Select name="bank_account_id" defaultValue={record?.bank_account_id || undefined}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a conta..." />
              </SelectTrigger>
              <SelectContent>
                {bankAccounts.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name} (R${' '}
                    {b.current_balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-4 pt-4">
            <Button type="submit" name="save" variant="outline" className="flex-1">
              {mode === 'edit' ? 'Salvar Alterações' : 'Salvar (Pendente)'}
            </Button>
            {mode !== 'edit' && (
              <Button
                type="submit"
                name="pay"
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white"
              >
                Salvar e Pagar
              </Button>
            )}
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
