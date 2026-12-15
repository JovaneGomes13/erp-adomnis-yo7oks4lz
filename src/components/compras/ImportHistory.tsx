import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Loader2, Receipt } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import pb from '@/lib/pocketbase/client'
import { withCompanyFilter } from '@/lib/company'
import { useAuth } from '@/hooks/use-auth'

export function ImportHistory() {
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    if (!user) return
    const fetchHistory = async () => {
      try {
        const records = await pb.collection('purchase_imports').getList(1, 50, {
          sort: '-created',
          expand: 'supplier_id',
          filter: withCompanyFilter(),
        })
        const rows: any[] = Array.isArray(records)
          ? records
          : Array.isArray((records as any)?.items)
            ? (records as any).items
            : []
        setHistory(rows)
      } catch (error) {
        console.error('Error fetching history:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchHistory()
  }, [user])

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)

  return (
    <Card className="animate-fade-in-up">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Receipt className="w-5 h-5 text-emerald-600" /> Histórico de Importações
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : history.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground bg-muted/30 rounded-lg border border-dashed">
            Nenhuma importação realizada ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data Emissão</TableHead>
                  <TableHead>Nº Nota</TableHead>
                  <TableHead>Fornecedor</TableHead>
                  <TableHead className="text-right">Valor Total</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>
                      {record.issue_date ? format(new Date(record.issue_date), 'dd/MM/yyyy') : '-'}
                    </TableCell>
                    <TableCell className="font-medium">{record.invoice_number}</TableCell>
                    <TableCell
                      className="max-w-[200px] truncate"
                      title={record.expand?.supplier_id?.name}
                    >
                      {record.expand?.supplier_id?.name || 'Desconhecido'}
                    </TableCell>
                    <TableCell className="text-right font-medium text-emerald-600">
                      {formatCurrency(record.total_amount)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="bg-emerald-50 text-emerald-700 border-emerald-200"
                      >
                        Importado
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
