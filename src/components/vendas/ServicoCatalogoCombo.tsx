import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { brl } from '@/lib/format'
import { cn } from '@/lib/utils'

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
 * Combo buscável do campo "Descrição do Serviço". Padrão combobox acessível
 * (WAI-ARIA 1.2): o input é o gatilho e recebe a digitação; a lista é
 * role="listbox" com navegação por setas e Enter, e o clique do mouse também
 * seleciona. Não usa Command/cmdk dentro do Popover: o item do cmdk devolvia
 * o foco ao trigger ao fechar, o onFocus reabria o dropdown e o clique parecia
 * não funcionar (bug relatado pelo usuário).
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
  const [highlighted, setHighlighted] = useState(0)
  // Depois de selecionar (ou fechar), o Popover devolve o foco ao input — sem
  // este flag o onFocus reabriria a lista imediatamente (loop de reabertura).
  const skipNextFocus = useRef(false)
  const listId = id ? `${id}-lista` : 'servico-catalogo-lista'

  const query = value.trim().toLowerCase()
  const matches = useMemo(() => {
    if (!query) return servicos
    return servicos.filter((s) => s.name.toLowerCase().includes(query))
  }, [servicos, query])
  const semResultado = matches.length === 0

  // Ao digitar/filtrar, destaca sempre a primeira opção da lista.
  useEffect(() => {
    setHighlighted(0)
  }, [query, servicos.length])

  // Mantém a opção destacada visível ao navegar com as setas.
  useEffect(() => {
    if (!open) return
    document.getElementById(`${listId}-op-${highlighted}`)?.scrollIntoView({ block: 'nearest' })
  }, [highlighted, open, listId])

  const fechar = () => {
    skipNextFocus.current = true
    setOpen(false)
  }

  const selecionar = (svc: ServicoOption) => {
    onSelectServico(svc)
    onChange(svc.name)
    fechar()
  }

  return (
    <Popover open={open} onOpenChange={(o) => (o ? setOpen(true) : fechar())}>
      <PopoverTrigger asChild>
        <div className="relative">
          <Input
            id={id}
            role="combobox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={
              open && !semResultado ? `${listId}-op-${highlighted}` : undefined
            }
            aria-label="Descrição do Serviço"
            autoComplete="off"
            disabled={disabled}
            value={value}
            placeholder="Busque um serviço do catálogo ou digite a descrição"
            onChange={(e) => {
              onChange(e.target.value)
              if (!open) setOpen(true)
            }}
            onFocus={() => {
              if (skipNextFocus.current) {
                skipNextFocus.current = false
                return
              }
              setOpen(true)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                if (!open) setOpen(true)
                if (matches.length > 0) setHighlighted((h) => Math.min(h + 1, matches.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setHighlighted((h) => Math.max(h - 1, 0))
              } else if (e.key === 'Enter') {
                // Com a lista aberta, Enter seleciona a opção destacada — e
                // NUNCA submete o form (nem quando a busca não acha nada).
                if (open) {
                  e.preventDefault()
                  e.stopPropagation()
                  if (matches[highlighted]) selecionar(matches[highlighted])
                }
              } else if (e.key === 'Escape') {
                if (open) {
                  // Impede que o Escape feche também o Dialog da venda: aqui ele
                  // só fecha a lista de serviços.
                  e.preventDefault()
                  e.stopPropagation()
                  fechar()
                }
              } else if (e.key === 'Tab' && open) {
                fechar()
              }
            }}
            className="pr-9"
          />
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
        // Mantém o foco no input: é ele que digita a busca e navega com setas.
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {semResultado ? (
          <div>
            <div className="px-3 py-2 text-sm text-muted-foreground">
              Nenhum serviço do catálogo para “{value.trim()}”.
            </div>
            <div className="border-t p-1">
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start text-emerald-700 hover:text-emerald-800"
                onClick={() => {
                  fechar()
                  onCadastrarNovo()
                }}
              >
                <Plus className="mr-2 h-4 w-4" /> Cadastrar novo serviço
              </Button>
            </div>
          </div>
        ) : (
          <ul id={listId} role="listbox" aria-label="Serviços do catálogo" className="p-1">
            {matches.map((s, i) => (
              <li key={s.id} role="presentation">
                <button
                  id={`${listId}-op-${i}`}
                  type="button"
                  role="option"
                  aria-selected={i === highlighted}
                  // preventDefault no mousedown preserva o foco no input
                  // (sem ele o blur fechava o popover antes do click).
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => selecionar(s)}
                  onMouseMove={() => setHighlighted(i)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-sm outline-none cursor-pointer',
                    i === highlighted && 'bg-accent text-accent-foreground',
                  )}
                >
                  <span className="truncate">{s.name}</span>
                  <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                    {brl(Number(s.price) || 0)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}
