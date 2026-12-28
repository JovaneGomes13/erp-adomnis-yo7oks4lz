/**
 * MUNICÍPIO (UF + Município pesquisável) — componente COMPARTILHADO do ERP.
 * Extraído do formulário Minha Empresa (0.0.360) e usado também no cadastro
 * do CLIENTE (destinatário da NFe) — MESMA tabela IBGE (BrasilAPI,
 * getMunicipios em services/ibge-municipios.ts, a MESMA fonte do hook NFe).
 * Mostra o código IBGE de 7 dígitos ao escolher. Sem UF (ou falha de rede) o
 * campo vira digitação livre — nunca bloqueia o cadastro.
 */
import { useEffect, useState } from 'react'
import { Check, ChevronsUpDown } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { getMunicipios, UF_OPTIONS, type MunicipioIBGE } from '@/services/ibge-municipios'

type MunicipioSelectorProps = {
  /** UF hoje (2 letras, ex.: "CE"); controlada pelo formulário dono. */
  uf: string
  /** Cidade hoje (ex.: "Fortaleza"); controlada pelo formulário dono. */
  cidade: string
  /** Código IBGE hoje (7 dígitos); controlado pelo formulário dono. */
  ibgeCode: string
  /** Rótulo do select de UF (default: "UF"). */
  ufLabel?: string
  /** Rótulo do combobox de município (default: "Município"). */
  cidadeLabel?: string
  /** Textos para aria-label dos controles (default: genéricos). */
  ufAriaLabel?: string
  cidadeAriaLabel?: string
  /** id do <button> de UF — liga ao <Label htmlFor>. */
  ufId?: string
  /** id do <button> do município — liga ao <Label htmlFor>. */
  cidadeId?: string
  /** Texto mostrado sob o combobox quando há cidade (default: mostra o código). */
  ibgeHint?: string
  /** Chamado com { uf, cidade, ibgeCode } a cada escolha do usuário. */
  onChange: (v: { uf: string; cidade: string; ibgeCode: string }) => void
  disabled?: boolean
}

export function MunicipioSelector({
  uf,
  cidade,
  ibgeCode,
  ufLabel = 'UF',
  cidadeLabel = 'Município',
  ufAriaLabel,
  cidadeAriaLabel,
  ufId,
  cidadeId,
  ibgeHint,
  onChange,
  disabled = false,
}: MunicipioSelectorProps) {
  const [municipios, setMunicipios] = useState<MunicipioIBGE[]>([])
  const [municipiosLoading, setMunicipiosLoading] = useState(false)
  const [cidadeOpen, setCidadeOpen] = useState(false)
  const ufSelecionada = (uf || '').trim().toUpperCase()

  useEffect(() => {
    if (!ufSelecionada) {
      setMunicipios([])
      return
    }
    let cancelled = false
    setMunicipiosLoading(true)
    getMunicipios(ufSelecionada)
      .then((list) => {
        if (!cancelled) setMunicipios(list)
      })
      .catch(() => {
        if (!cancelled) setMunicipios([])
      })
      .finally(() => {
        if (!cancelled) setMunicipiosLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [ufSelecionada])

  return (
    <div className="grid grid-cols-[100px_1fr] gap-2">
      <div className="space-y-2">
        <Label htmlFor={ufId}>{ufLabel}</Label>
        <Select
          value={ufSelecionada}
          disabled={disabled}
          onValueChange={(v) => {
            // Trocou a UF: o município pertence à lista da UF nova — limpa
            // cidade e código IBGE (a lista recarrega pelo useEffect).
            onChange({ uf: v, cidade: '', ibgeCode: '' })
          }}
        >
          <SelectTrigger id={ufId} aria-label={ufAriaLabel || `UF do ${cidadeLabel.toLowerCase()}`}>
            <SelectValue placeholder="—" />
          </SelectTrigger>
          <SelectContent className="max-h-64">
            {UF_OPTIONS.map((op) => (
              <SelectItem key={op.value} value={op.value}>
                {op.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor={cidadeId}>{cidadeLabel}</Label>
        <Popover open={cidadeOpen} onOpenChange={setCidadeOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={cidadeOpen}
              aria-label={cidadeAriaLabel || 'Município (busca na tabela IBGE)'}
              disabled={disabled}
              className="w-full justify-between font-normal bg-background"
            >
              <span className="truncate">
                {cidade?.trim() ? cidade : 'Selecione o município...'}
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="min-w-[260px] w-[min(24rem,calc(100vw-2rem))] p-0"
            align="start"
          >
            <Command>
              <CommandInput placeholder="Buscar município..." />
              <CommandList>
                <CommandEmpty>
                  {municipiosLoading
                    ? 'Carregando municípios...'
                    : ufSelecionada
                      ? 'Nenhum município encontrado.'
                      : 'Selecione a UF primeiro.'}
                </CommandEmpty>
                <CommandGroup>
                  {municipios.map((m) => (
                    <CommandItem
                      key={m.codigo_ibge}
                      value={m.nome}
                      onSelect={() => {
                        // cmdk >= 1.0: fecha sobre a OPTION do map (nome +
                        // código IBGE reais), nunca comparando labels.
                        onChange({ uf: ufSelecionada, cidade: m.nome, ibgeCode: m.codigo_ibge })
                        setCidadeOpen(false)
                      }}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          cidade === m.nome ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      {m.nome}
                      <span className="ml-auto text-xs text-muted-foreground">{m.codigo_ibge}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        {cidade?.trim() && (
          <p className="text-xs text-muted-foreground">
            {ibgeHint ?? (ibgeCode?.trim() ? `Código IBGE: ${ibgeCode}` : '')}
          </p>
        )}
      </div>
    </div>
  )
}
