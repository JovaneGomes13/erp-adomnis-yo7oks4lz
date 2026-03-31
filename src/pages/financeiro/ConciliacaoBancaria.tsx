import { useState, useEffect } from 'react'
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
import { useAuth } from '@/hooks/use-auth'
import { getBankAccounts, createBankTransaction, getBankTransactions } from '@/services/financial'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRealtime } from '@/hooks/use-realtime'

export default function ConciliacaoBancaria() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [transactions, setTransactions] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [selectedAccount, setSelectedAccount] = useState<string>('')

  const loadData = async () => {
    try {
      const [acc, tx] = await Promise.all([getBankAccounts(), getBankTransactions()])
      setAccounts(acc)
      setTransactions(tx)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('bank_transactions', loadData)

  const parseOFX = (ofxString: string) => {
    const parsed = []
    const stmtTrnRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/g
    let match
    while ((match = stmtTrnRegex.exec(ofxString)) !== null) {
      const block = match[1]
      const amtMatch = /<TRNAMT>([^<]+)/.exec(block)
      const idMatch = /<FITID>([^<]+)/.exec(block)
      const memoMatch = /<MEMO>([^<]+)/.exec(block)
      const dateMatch = /<DTPOSTED>([^<]+)/.exec(block)

      if (amtMatch && idMatch) {
        const amount = parseFloat(amtMatch[1])
        const dateStr = dateMatch ? dateMatch[1].substring(0, 8) : ''
        let date = new Date().toISOString()
        if (dateStr.length === 8) {
          date = new Date(
            `${dateStr.substring(0, 4)}-${dateStr.substring(4, 6)}-${dateStr.substring(6, 8)}T12:00:00Z`,
          ).toISOString()
        }
        parsed.push({
          type: amount < 0 ? 'Saída' : 'Entrada',
          date,
          amount: Math.abs(amount),
          ofx_id: idMatch[1].trim(),
          description: memoMatch ? memoMatch[1].trim() : 'Transação',
        })
      }
    }
    return parsed
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !selectedAccount) return
    const text = await file.text()
    const parsedTxs = parseOFX(text)

    let imported = 0
    for (const t of parsedTxs) {
      try {
        await createBankTransaction({
          user_id: user?.id,
          bank_account_id: selectedAccount,
          ...t,
        })
        imported++
      } catch (err) {
        console.error('Ignored error, likely duplicate ofx_id', err)
      }
    }

    toast({
      title: 'Processado',
      description: `${imported} transações importadas com sucesso.`,
      className: 'bg-emerald-50',
    })
    loadData()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#024756]">
          Conciliação e Extrato OFX
        </h1>
        <p className="text-muted-foreground">
          Importe extratos (OFX) e visualize as movimentações reais.
        </p>
      </div>

      <Card className="border-dashed border-2 border-[#e6e6e6] bg-[#fdfdfd]">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <FileUp className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Importar Extrato Bancário</h3>
          <div className="flex gap-4 mb-6">
            <Select value={selectedAccount} onValueChange={setSelectedAccount}>
              <SelectTrigger className="w-[250px]">
                <SelectValue placeholder="Selecione a conta bancária..." />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            className="relative bg-[#024756] hover:bg-[#024756]/90 text-white"
            disabled={!selectedAccount}
          >
            <Upload className="w-4 h-4 mr-2" /> Selecionar Arquivo OFX
            <input
              type="file"
              accept=".ofx"
              onChange={handleUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
              disabled={!selectedAccount}
            />
          </Button>
        </CardContent>
      </Card>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6]">
          <h3 className="font-semibold">Histórico de Transações do Extrato</h3>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Conta Bancária</TableHead>
                <TableHead>Descrição do Banco</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    {new Date(t.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {t.expand?.bank_account_id?.name}
                  </TableCell>
                  <TableCell className="font-mono text-sm">{t.description}</TableCell>
                  <TableCell className="text-right font-medium">
                    <div className="flex justify-end items-center gap-2">
                      {t.type === 'Entrada' ? (
                        <>
                          <ArrowUpCircle className="w-4 h-4 text-emerald-500" />{' '}
                          <span className="text-emerald-600">
                            R$ {t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </>
                      ) : (
                        <>
                          <ArrowDownCircle className="w-4 h-4 text-rose-500" />{' '}
                          <span className="text-rose-600">
                            - R$ {t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {transactions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">
                    Nenhuma transação importada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
