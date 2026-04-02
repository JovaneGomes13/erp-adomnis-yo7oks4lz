import { MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface Props {
  record: any
  onAction: (action: string, record: any) => void
}

export function ContasPagarRowActions({ record, onAction }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Abrir menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {record.status === 'Pendente' && (
          <>
            <DropdownMenuItem onClick={() => onAction('pay_ca', record)}>
              Pagar pelo CA de Bolso
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onAction('pay', record)}>
              Informar pagamento
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuItem onClick={() => onAction('edit', record)}>
          Editar lançamento
        </DropdownMenuItem>
        {record.status === 'Pendente' && (
          <DropdownMenuItem onClick={() => onAction('schedule', record)}>
            Marcar como agendado
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onAction('clone', record)}>
          Clonar lançamento
        </DropdownMenuItem>
        {(record.status === 'Pago' || record.status === 'Cancelado') && (
          <DropdownMenuItem onClick={() => onAction('revert', record)}>
            Voltar para em Aberto
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => onAction('details', record)}>
          Ver detalhes do lançamento
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onAction('delete', record)}
          className="text-rose-600 focus:bg-rose-50 focus:text-rose-700"
        >
          Excluir lançamento
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
