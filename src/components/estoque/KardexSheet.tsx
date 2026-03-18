import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { History, ArrowDownRight, ArrowUpRight } from 'lucide-react'
import useInventoryStore from '@/stores/useInventoryStore'

type KardexSheetProps = {
  productId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function KardexSheet({ productId, open, onOpenChange }: KardexSheetProps) {
  const { products, kardex } = useInventoryStore()

  const product = products.find((p) => p.id === productId)
  const productKardex = kardex.filter((k) => k.productId === productId)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="sm:max-w-[600px] flex flex-col h-full bg-[#fdfdfd] border-l-[#e6e6e6]"
      >
        <SheetHeader className="pb-4 border-b border-[#e6e6e6]">
          <SheetTitle className="flex items-center gap-2 text-[#024756]">
            <History className="w-5 h-5" />
            Kardex do Produto
          </SheetTitle>
          <SheetDescription>
            Histórico completo de movimentações de entrada e saída.
          </SheetDescription>
        </SheetHeader>

        {product && (
          <div className="py-4 space-y-1 border-b border-[#e6e6e6]">
            <p className="font-semibold text-lg">{product.name}</p>
            <p className="text-sm text-muted-foreground">
              Cód: {product.ean} | SKU: {product.sku}
            </p>
            <p className="text-sm font-medium mt-2">
              Saldo Atual:{' '}
              <span className="text-[#024756] text-lg">
                {product.currentStock} {product.unit}
              </span>
            </p>
          </div>
        )}

        <div className="flex-1 overflow-auto -mx-6 px-6 mt-4">
          <Table>
            <TableHeader className="bg-muted/50 sticky top-0">
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Documento / Origem</TableHead>
                <TableHead className="text-center">Tipo</TableHead>
                <TableHead className="text-right">Qtd</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {productKardex.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    Nenhuma movimentação registrada para este produto.
                  </TableCell>
                </TableRow>
              ) : (
                productKardex.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {entry.date}
                    </TableCell>
                    <TableCell className="font-medium text-sm">{entry.document}</TableCell>
                    <TableCell className="text-center">
                      {entry.type === 'in' ? (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 flex gap-1 w-fit mx-auto">
                          <ArrowUpRight className="w-3 h-3" /> Entrada
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 flex gap-1 w-fit mx-auto"
                        >
                          <ArrowDownRight className="w-3 h-3" /> Saída
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {entry.type === 'in' ? '+' : '-'}
                      {entry.qty}
                    </TableCell>
                    <TableCell className="text-right font-bold text-[#024756]">
                      {entry.balance}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </SheetContent>
    </Sheet>
  )
}
