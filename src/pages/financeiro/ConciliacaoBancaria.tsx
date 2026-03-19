import { useState } from 'react'
import { ArrowDownCircle, ArrowUpCircle, CheckCircle2, Upload, FileUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import useFinancialStore, {
  updatePayableStatus,
  updateReceivableStatus,
} from '@/stores/useFinancialStore'
import { cn } from '@/lib/utils'

type BankTransaction = {
  id: string
  date: string
  description: string
  value: number
  type: 'in' | 'out'
  reconciled: boolean
}

const MOCK_OFX_DATA: BankTransaction[] = [
  {
    id: 't1',
    date: '2026-03-10',
    description: 'TED RECEBIDA - TECH SOLUTIONS',
    value: 15500.0,
    type: 'in',
    reconciled: false,
  },
  {
    id: 't2',
    date: '2026-03-15',
    description: 'PAG TITULO IMOB CENTRO',
    value: 3500.0,
    type: 'out',
    reconciled: false,
  },
  {
    id: 't3',
    date: '2026-03-16',
    description: 'TARIFA BANCARIA',
    value: 45.5,
    type: 'out',
    reconciled: false,
  },
]

export default function ConciliacaoBancaria() {
  const { payables, receivables } = useFinancialStore()
  const { toast } = useToast()
  const [transactions, setTransactions] = useState<BankTransaction[]>([])
  const [hasUploaded, setHasUploaded] = useState(false)
  const [conciliationModal, setConciliationModal] = useState<{
    open: boolean
    transaction: BankTransaction | null
  }>({ open: false, transaction: null })

  const handleUpload = () => {
    setTransactions(MOCK_OFX_DATA)
    setHasUploaded(true)
    toast({
      title: 'Arquivo Importado',
      description: 'Extrato bancário OFX processado com sucesso.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  const handleOpenConciliation = (t: BankTransaction) => {
    setConciliationModal({ open: true, transaction: t })
  }

  const handleConciliate = (matchId: string | number, type: 'in' | 'out') => {
    if (type === 'out') {
      updatePayableStatus(matchId, 'Pago')
    } else {
      updateReceivableStatus(matchId, 'Recebido')
    }

    setTransactions((prev) =>
      prev.map((t) =>
        t.id === conciliationModal.transaction?.id ? { ...t, reconciled: true } : t,
      ),
    )
    setConciliationModal({ open: false, transaction: null })

    toast({
      title: 'Lançamento Conciliado',
      description: 'O registro foi vinculado e baixado com sucesso.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  const handleConciliateDirect = () => {
    setTransactions((prev) =>
      prev.map((t) =>
        t.id === conciliationModal.transaction?.id ? { ...t, reconciled: true } : t,
      ),
    )
    setConciliationModal({ open: false, transaction: null })
    toast({
      title: 'Lançamento Baixado Direto',
      description: 'O registro bancário foi aceito sem vínculo.',
    })
  }

  const renderMatchList = () => {
    if (!conciliationModal.transaction) return null
    const t = conciliationModal.transaction

    const candidates =
      t.type === 'out'
        ? payables.filter((p) => p.status !== 'Pago')
        : receivables.filter((r) => r.status !== 'Recebido')

    return (
      <div className="space-y-4 mt-4">
        <div className="bg-muted/50 p-4 rounded-lg border border-[#e6e6e6]">
          <p className="text-sm font-semibold mb-1">Transação do Banco:</p>
          <div className="flex justify-between items-center">
            <span className="text-sm">{t.description}</span>
            <span
              className={cn('font-bold', t.type === 'in' ? 'text-emerald-600' : 'text-rose-600')}
            >
              {t.type === 'in' ? '+' : '-'} R${' '}
              {t.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <p className="text-sm font-medium text-muted-foreground mt-4">
          Possíveis vínculos em aberto:
        </p>
        <div className="max-h-[300px] overflow-auto space-y-2">
          {candidates.length === 0 ? (
            <p className="text-sm text-center py-4 text-muted-foreground">
              Nenhum registro em aberto encontrado.
            </p>
          ) : (
            candidates.map((c) => (
              <div
                key={c.id}
                className="flex justify-between items-center p-3 border rounded-md hover:bg-slate-50 transition-colors"
              >
                <div>
                  <p className="font-medium text-sm">{c.description}</p>
                  <p className="text-xs text-muted-foreground">
                    Vencimento:{' '}
                    {new Date(c.dueDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-semibold text-sm">
                    R$ {c.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                  <Button size="sm" onClick={() => handleConciliate(c.id, t.type)}>
                    Vincular e Baixar
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Conciliação Bancária</h1>
        <p className="text-muted-foreground">
          Importe extratos (OFX) e vincule automaticamente com seus lançamentos.
        </p>
      </div>

      {!hasUploaded ? (
        <Card className="border-dashed border-2 border-[#e6e6e6] bg-[#fdfdfd]">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <FileUp className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Importar Extrato Bancário</h3>
            <p className="text-sm text-muted-foreground max-w-sm mb-6">
              Arraste e solte o seu arquivo OFX ou CSV gerado pelo banco para iniciar a conciliação
              automática.
            </p>
            <Button
              className="bg-[#024756] hover:bg-[#024756]/90 text-white"
              onClick={handleUpload}
            >
              <Upload className="w-4 h-4 mr-2" /> Selecionar Arquivo OFX
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-[#e6e6e6]">
          <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] flex flex-row items-center justify-between">
            <div>
              <h3 className="font-semibold">Transações Importadas</h3>
              <p className="text-sm text-muted-foreground">Arquivo: extrato_itau_marzo.ofx</p>
            </div>
            <Button variant="outline" onClick={() => setHasUploaded(false)} size="sm">
              Importar Outro
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Descrição do Banco</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      {new Date(t.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                    </TableCell>
                    <TableCell className="font-mono text-sm">{t.description}</TableCell>
                    <TableCell className="text-right font-medium">
                      <div className="flex justify-end items-center gap-2">
                        {t.type === 'in' ? (
                          <>
                            <ArrowUpCircle className="w-4 h-4 text-emerald-500" />{' '}
                            <span className="text-emerald-600">
                              R$ {t.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                          </>
                        ) : (
                          <>
                            <ArrowDownCircle className="w-4 h-4 text-rose-500" />{' '}
                            <span className="text-rose-600">
                              - R$ {t.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {t.reconciled ? (
                        <Badge className="bg-emerald-500 hover:bg-emerald-600">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Conciliado
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-amber-100 text-amber-800">
                          Pendente
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {!t.reconciled && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenConciliation(t)}
                        >
                          Conciliar
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog
        open={conciliationModal.open}
        onOpenChange={(o) => !o && setConciliationModal({ open: false, transaction: null })}
      >
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Vincular Lançamento</DialogTitle>
          </DialogHeader>
          {renderMatchList()}
          <DialogFooter className="mt-4 border-t pt-4 sm:justify-between">
            <Button
              variant="ghost"
              onClick={() => setConciliationModal({ open: false, transaction: null })}
            >
              Cancelar
            </Button>
            <Button variant="secondary" onClick={handleConciliateDirect}>
              Lançar sem Vínculo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
