import { MapPin, Plus, Trash2, Copy, Wand2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { ServicoFiscalData, ServicoIssCidade } from '@/services/catalog'
import ServicoDadosFiscais from '@/components/cadastros/ServicoDadosFiscais'

/**
 * Dados Fiscais + Impostos Municipais do cadastro de SERVIÇO (referência
 * Conta Azul 'Novo serviço'). Renderizado SOMENTE quando item_kind = 'servico'
 * (decisão do dono: produtos não têm dados fiscais nesta rodada).
 *
 * A seção 'Dados fiscais' (combo de CNAE com sugestões, natureza, indicador,
 * códigos e Reforma Tributária) vive em ServicoDadosFiscais.tsx; aqui fica a
 * grade de 'Impostos municipais' (ISS por cidade).
 */
const introText =
  'Consulte os dados abaixo com seu contador, ou valide em uma nota fiscal emitida com este serviço na sua prefeitura.'

type Props = {
  fiscal: ServicoFiscalData
  onChange: (f: ServicoFiscalData) => void
  /** Alíquota de ISS padrão das configurações fiscais da empresa (nfse_emitters.iss_rate). */
  defaultIssRate?: number
}

export default function ServicoFiscalSections({ fiscal, onChange, defaultIssRate }: Props) {
  const set = (patch: Partial<ServicoFiscalData>) => onChange({ ...fiscal, ...patch })

  return (
    <div className="space-y-6">
      {/* ------------------------- DADOS FISCAIS ------------------------- */}
      <section className="rounded-lg border border-border/70 p-4 space-y-4">
        <div>
          <h3 className="text-sm font-semibold">Dados fiscais</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{introText}</p>
        </div>
        <ServicoDadosFiscais fiscal={fiscal} set={set} />
      </section>

      {/* --------------------- IMPOSTOS MUNICIPAIS ---------------------- */}
      <section className="rounded-lg border border-border/70 p-4 space-y-3">
        <div>
          <h3 className="text-sm font-semibold">Impostos municipais</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Informe nos campos abaixo as alíquotas devidas aos municípios onde o serviço está sendo
            prestado.
          </p>
        </div>

        {fiscal.iss_cities.length > 0 && (
          <div className="space-y-2">
            {fiscal.iss_cities.map((row, idx) => {
              const upd = (patch: Partial<ServicoIssCidade>) => {
                const next = fiscal.iss_cities.map((r, i) => (i === idx ? { ...r, ...patch } : r))
                set({ iss_cities: next })
              }
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 md:grid-cols-[1fr_120px_150px_170px_40px] items-end gap-2"
                >
                  <div className="space-y-1">
                    <Label htmlFor={`iss-city-${idx}`} className="text-xs">
                      Cidade
                    </Label>
                    <Input
                      id={`iss-city-${idx}`}
                      value={row.city}
                      onChange={(e) => upd({ city: e.target.value })}
                      placeholder="Cidade/UF"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`iss-rate-${idx}`} className="text-xs">
                      Alíquota ISS (%)
                    </Label>
                    <Input
                      id={`iss-rate-${idx}`}
                      type="number"
                      step="0.01"
                      min="0"
                      value={row.rate || ''}
                      onChange={(e) => upd({ rate: Number(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">ISS retido</Label>
                    <Select
                      value={row.retained ? 'sim' : 'nao'}
                      onValueChange={(v) => upd({ retained: v === 'sim' })}
                    >
                      <SelectTrigger aria-label={`ISS retido em ${row.city || 'cidade'}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nao">Não</SelectItem>
                        <SelectItem value="sim">Sim</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Responsável pelo recolhimento</Label>
                    <Select
                      value={row.responsible || 'Prestador'}
                      onValueChange={(v) =>
                        upd({ responsible: v === 'Tomador' ? 'Tomador' : 'Prestador' })
                      }
                    >
                      <SelectTrigger aria-label={`Responsável pelo ISS em ${row.city || 'cidade'}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Prestador">Prestador</SelectItem>
                        <SelectItem value="Tomador">Tomador</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remover cidade ${row.city || idx + 1}`}
                    onClick={() =>
                      set({ iss_cities: fiscal.iss_cities.filter((_, i) => i !== idx) })
                    }
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              )
            })}
          </div>
        )}

        {fiscal.iss_cities.length === 0 && (
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" /> Nenhuma cidade informada — o ISS usará o padrão das
            configurações fiscais na emissão.
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              set({
                iss_cities: [
                  ...fiscal.iss_cities,
                  { city: '', rate: 0, retained: false, responsible: 'Prestador' },
                ],
              })
            }
          >
            <Plus className="mr-1.5 h-4 w-4" /> Nova cidade
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={fiscal.iss_cities.length === 0}
            onClick={() =>
              set({
                iss_cities: fiscal.iss_cities.map((r) => ({
                  ...r,
                  rate: Number(defaultIssRate) || 0,
                })),
              })
            }
          >
            <Wand2 className="mr-1.5 h-4 w-4" /> Usar padrão das configurações
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={fiscal.iss_cities.length < 2}
            onClick={() => {
              const src = fiscal.iss_cities.find((r) => Number(r.rate) > 0)
              if (!src) return
              set({
                iss_cities: fiscal.iss_cities.map((r) => ({ ...r, rate: Number(src.rate) || 0 })),
              })
            }}
          >
            <Copy className="mr-1.5 h-4 w-4" /> Replicar impostos
          </Button>
        </div>
      </section>
    </div>
  )
}
