import { useEffect, useState } from 'react'
import { Loader2, MapPin, Plus, Trash2, Copy, Wand2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { ServicoFiscalData, ServicoIssCidade } from '@/services/catalog'
import { getCompanyCnaePrincipal } from '@/services/catalog'

/**
 * Dados Fiscais + Impostos Municipais do cadastro de SERVIÇO (referência
 * Conta Azul 'Novo serviço'). Renderizado SOMENTE quando item_kind = 'servico'
 * (decisão do dono: produtos não têm dados fiscais nesta rodada).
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

  /** CNAE principal da empresa (buscado uma vez; falha é silenciosa). */
  const [companyCnae, setCompanyCnae] = useState('')
  const [cnaeLoading, setCnaeLoading] = useState(false)

  useEffect(() => {
    if (fiscal.use_company_cnae && !companyCnae) {
      setCnaeLoading(true)
      getCompanyCnaePrincipal()
        .then((r) => {
          setCompanyCnae(r.cnae)
          // Persiste o CNAE buscado no estado do formulário: se salvo com o
          // toggle ligado, o CNAE da empresa vai junto (e volta na edição).
          if (r.cnae) onChange({ ...fiscal, cnae: r.cnae })
        })
        .finally(() => setCnaeLoading(false))
    }
    // Roda só quando o toggle muda — companyCnae é cache da sessão do modal.
  }, [fiscal.use_company_cnae]) // eslint-disable-line react-hooks/exhaustive-deps

  // Enquanto busca o CNAE da empresa, o campo fica desabilitado (readOnly +
  // disabled para não ficar 'editável' nem disparar onChange).
  const cnaeDisabled = fiscal.use_company_cnae || cnaeLoading

  return (
    <div className="space-y-6">
      {/* ------------------------- DADOS FISCAIS ------------------------- */}
      <section className="rounded-lg border border-border/70 p-4 space-y-4">
        <div>
          <h3 className="text-sm font-semibold">Dados fiscais</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{introText}</p>
        </div>

        {/* CNAE principal + natureza */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fiscal-cnae">CNAE principal</Label>
            <div className="flex flex-col gap-2">
              <Input
                id="fiscal-cnae"
                value={fiscal.use_company_cnae ? companyCnae || fiscal.cnae : fiscal.cnae}
                onChange={(e) => set({ cnae: e.target.value })}
                readOnly={fiscal.use_company_cnae}
                disabled={cnaeDisabled}
                placeholder={cnaeLoading ? 'Buscando CNAE da empresa…' : 'Ex.: 6201-5/01'}
                aria-describedby="fiscal-cnae-desc"
              />
              <div className="flex items-center gap-2">
                <Switch
                  id="fiscal-use-company-cnae"
                  checked={fiscal.use_company_cnae}
                  onCheckedChange={(v) => {
                    if (v && !companyCnae) setCnaeLoading(true)
                    set({ use_company_cnae: v })
                  }}
                  aria-label="Utilizar o CNAE principal — Dados Empresa"
                />
                <Label
                  htmlFor="fiscal-use-company-cnae"
                  className="text-xs font-normal cursor-pointer"
                >
                  Utilizar o CNAE principal — Dados Empresa
                </Label>
              </div>
              <p id="fiscal-cnae-desc" className="text-xs text-muted-foreground">
                Este CNAE determina os códigos seguintes.
              </p>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="fiscal-op-nature">Natureza de operação</Label>
            <Input
              id="fiscal-op-nature"
              value={fiscal.operation_nature}
              onChange={(e) => set({ operation_nature: e.target.value })}
              placeholder="Ex.: Prestação de serviço"
            />
          </div>
        </div>

        {/* Códigos: municipal, NBS, complementar, benefício, LC 116 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fiscal-cod-municipal">Código de serviço municipal</Label>
            <Input
              id="fiscal-cod-municipal"
              value={fiscal.service_code_municipal}
              onChange={(e) => set({ service_code_municipal: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fiscal-nbs">Código NBS (Nomenclatura Brasileira de Serviços)</Label>
            <Input
              id="fiscal-nbs"
              value={fiscal.nbs_code}
              onChange={(e) => set({ nbs_code: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fiscal-cod-compl">Código complementar municipal</Label>
            <Input
              id="fiscal-cod-compl"
              value={fiscal.complementary_municipal_code}
              onChange={(e) => set({ complementary_municipal_code: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fiscal-beneficio">Identificador do benefício municipal</Label>
            <Input
              id="fiscal-beneficio"
              value={fiscal.municipal_benefit_id}
              onChange={(e) => set({ municipal_benefit_id: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fiscal-lc116">Código de Lei Complementar 116</Label>
            <Input
              id="fiscal-lc116"
              value={fiscal.lc116_code}
              onChange={(e) => set({ lc116_code: e.target.value })}
            />
          </div>
        </div>

        {/* Reforma Tributária — IBS/CBS */}
        <div className="space-y-3 border-t border-border/60 pt-4">
          <h4 className="text-sm font-medium">Reforma Tributária – IBS/CBS</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fiscal-ibscbs-op" className="text-xs">
                Código indicador de operação IBS/CBS — Simples Nacional
              </Label>
              <Select
                value={fiscal.ibs_cbs_operation_code || 'none'}
                onValueChange={(v) => set({ ibs_cbs_operation_code: v === 'none' ? '' : v })}
              >
                <SelectTrigger id="fiscal-ibscbs-op">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Não se aplica</SelectItem>
                  <SelectItem value="Prestado">Prestado</SelectItem>
                  <SelectItem value="Retido">Retido</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="fiscal-simples-ativ" className="text-xs">
                Código da atividade do Simples Nacional
              </Label>
              <Input
                id="fiscal-simples-ativ"
                value={fiscal.simples_activity_code}
                onChange={(e) => set({ simples_activity_code: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fiscal-classtrib" className="text-xs">
                Código de Classificação Tributária
              </Label>
              <Input
                id="fiscal-classtrib"
                value={fiscal.tax_classification}
                onChange={(e) => set({ tax_classification: e.target.value })}
              />
            </div>
          </div>
        </div>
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
