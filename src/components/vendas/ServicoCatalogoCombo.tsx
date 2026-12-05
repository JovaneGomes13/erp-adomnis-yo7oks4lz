import { useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command'
import { brl } from '@/lib/format'

/** Opção do catálogo de serviços (products, item_kind='servico') para o combo da venda. */
export type ServicoOption = {
  id: string
  name: string
  price: number
  /** Registro cru do PocketBase — fonte dos fiscal_* herdados pelo item da venda. */
  raw?: any
}

type Props = {
  value: string
  onChange: (v: string) => void
  servicos: ServicoOption[]
  onSelectServico: (svc: ServicoOption) => void
  onCadastrarNovo: () => void
  disabled?: boolean
  id?: string
}

/**
 * Combo buscável do campo "Descrição do Serviço" (padrão Popover+Command,
 * como o CNAE principal de ServicoDadosFiscais). O input continua aceitando
 * texto livre: ao digitar, lista os serviços cadastrados da empresa
 * (item_kind='servico', filtro estrito de company feito no carregamento);
 * sem resultado, oferece o botão "Cadastrar novo serviço".
 */
export default function ServicoCatalogoCombo({
  value,
  onChange,
  servicos,
  onSelectServico,
  onCadastrarNovo,
  disabled,
  id,
}: Props) {
  const [open, setOpen] = useState(false)
  const query = value.trim().toLowerCase()
  const matches = useMemo(() => {
    if (!query) return servicos
    return servicos.filter((s) => s.name.toLowerCase().includes(query))
  }, [servicos, query])
  const semResultado = matches.length === 0

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="relative">
          <Input
            id={id}
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            aria-label="Descrição do Serviço"
            autoComplete="off"
            disabled={disabled}
            value={value}
            placeholder="Busque um serviço do catálogo ou digite a descrição"
            onChange={(e) => {
              onChange(e.target.value)
              if (!open) setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            className="pr-9"
          />
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
        // Mantém o foco no input: é ele que digita a busca (padrão autocomplete).
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <Command shouldFilter={false}>
          <CommandList>
            {semResultado ? (
              <>
                <div className="px-3 py-2 text-sm text-muted-foreground">
                  Nenhum serviço do catálogo para “{value.trim()}”.
                </div>
                <div className="border-t p-1">
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full justify-start text-emerald-700 hover:text-emerald-800"
                    onClick={() => {
                      setOpen(false)
                      onCadastrarNovo()
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" /> Cadastrar novo serviço
                  </Button>
                </div>
              </>
            ) : (
              <CommandGroup>
                {matches.map((s) => (
                  <CommandItem
                    key={s.id}
                    value={s.id}
                    onSelect={() => {
                      onSelectServico(s)
                      setOpen(false)
                    }}
                    className="justify-between gap-2"
                  >
                    <span className="truncate">{s.name}</span>
                    <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                      {brl(Number(s.price) || 0)}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
