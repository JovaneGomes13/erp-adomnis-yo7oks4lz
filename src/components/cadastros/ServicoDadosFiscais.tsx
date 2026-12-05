import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronsUpDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { ServicoFiscalData } from '@/services/catalog'
import { getCompanyCnaePrincipal } from '@/services/catalog'
import { CNAE_SERVICOS, cnaeLabelOf } from '@/lib/cnae-servicos'
import { naturezaOptions, opIndicatorOptions } from '@/lib/cindop'

/**
 * Seção "Dados fiscais" do cadastro de SERVIÇO (referência Conta Azul).
 *
 * - CNAE principal: combo buscável (Popover + Command). Ao escolher, sugere
 *   LC 116, código municipal e NBS da tabela src/lib/cnae-servicos.ts —
 *   qualquer sugestão pode ser sobrescrita campo a campo.
 * - Toggle 'Utilizar o CNAE principal — Dados Empresa' preenche o mesmo combo
 *   com o CNAE do emissor NFS-e da empresa.
 * - Natureza de operação e Código indicador de operação: selects com as
 *   opções usuais (salvos em fiscal_operation_nature / fiscal_operation_indicator).
 */
export default function ServicoDadosFiscais({
  fiscal,
  set,
}: {
  fiscal: ServicoFiscalData
  set: (patch: Partial<ServicoFiscalData>) => void
}) {
  /** CNAE principal da empresa (buscado uma vez; falha é silenciosa). */
  const [companyCnae, setCompanyCnae] = useState('')
  const [cnaeLoading, setCnaeLoading] = useState(false)
  const [cnaeOpen, setCnaeOpen] = useState(false)
  /** Texto digitado no campo de busca do combo (filtra a tabela). */
  const [cnaeQuery, setCnaeQuery] = useState('')

  useEffect(() => {
    if (!fiscal.use_company_cnae || companyCnae) return
    let alive = true
    setCnaeLoading(true)
    getCompanyCnaePrincipal()
      .then((r) => {
        if (!alive) return
        setCompanyCnae(r.cnae)
        // Persiste o CNAE buscado no estado do formulário: se salvo com o
        // toggle ligado, o CNAE da empresa vai junto (e volta na edição).
        if (r.cnae) set({ cnae: r.cnae })
      })
      .finally(() => {
        if (alive) setCnaeLoading(false)
      })
    return () => {
      alive = false
    }
    // Roda só quando o toggle liga — companyCnae é cache da sessão do modal.
  }, [fiscal.use_company_cnae]) // eslint-disable-line react-hooks/exhaustive-deps

  // Enquanto busca o CNAE da empresa, o combo fica desabilitado.
  const cnaeDisabled = fiscal.use_company_cnae || cnaeLoading

  /** CNAEs da tabela filtrados pelo texto digitado (código, rótulo ou ambos). */
  const filteredCnaes = useMemo(() => {
    const q = cnaeQuery.trim().toLowerCase()
    if (!q) return CNAE_SERVICOS.slice(0, 30)
    return CNAE_SERVICOS.filter((e) => e.label.toLowerCase().includes(q)).slice(0, 30)
  }, [cnaeQuery])

  const savedCnae = String(fiscal.cnae || '')
  /** Rótulo exibido no gatilho: tabela > CNAE salvo cru. */
  const cnaeDisplay = (savedCnae && cnaeLabelOf(savedCnae)) || savedCnae

  /**
   * Escolha no combo: grava o CNAE e aplica as sugestões de LC 116, código
   * municipal e NBS da tabela. Campos já preenchidos são sobrescritos — igual
   * ao Conta Azul — e o usuário pode corrigir qualquer um depois.
   */
  const handleCnaeSelect = (cnae: string) => {
    const entry = CNAE_SERVICOS.find((e) => e.cnae === cnae)
    setCnaeOpen(false)
    setCnaeQuery('')
    if (entry) {
      set({
        cnae,
        lc116_code: entry.lc116,
        service_code_municipal: entry.municipal,
        nbs_code: entry.nbs,
      })
    } else {
      set({ cnae })
    }
  }

  return (
    <div className="space-y-4">
      {/* CNAE principal (combo buscável) + natureza de operação */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="fiscal-cnae">CNAE principal</Label>
          <div className="flex flex-col gap-2">
            <Popover open={cnaeOpen} onOpenChange={setCnaeOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={cnaeOpen}
                  aria-label="CNAE principal"
                  id="fiscal-cnae"
                  disabled={cnaeDisabled}
                  className={cn(
                    'w-full justify-between font-normal',
                    !cnaeDisplay && 'text-muted-foreground',
                  )}
                >
                  <span className="truncate">
                    {cnaeLoading
                      ? 'Buscando CNAE da empresa…'
                      : cnaeDisplay || 'Selecione o CNAE principal'}
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                <Command shouldFilter={false}>
                  <CommandInput
                    placeholder="Buscar CNAE (ex.: contabilidade, 6920-6/01)…"
                    value={cnaeQuery}
                    onValueChange={setCnaeQuery}
                  />
                  <CommandList>
                    <CommandEmpty>
                      Nenhum CNAE na tabela para “{cnaeQuery}” — preencha os códigos abaixo
                      manualmente.
                    </CommandEmpty>
                    <CommandGroup>
                      {filteredCnaes.map((e) => (
                        <CommandItem key={e.cnae} value={e.cnae} onSelect={handleCnaeSelect}>
                          <Check
                            className={cn(
                              'mr-2 h-4 w-4',
                              savedCnae === e.cnae ? 'opacity-100' : 'opacity-0',
                            )}
                          />
                          {e.label}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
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
            <p className="text-xs text-muted-foreground">
              Este CNAE determina os códigos seguintes — ao escolher, LC 116, código municipal e NBS
              são sugeridos automaticamente.
            </p>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="fiscal-op-nature">Natureza de operação</Label>
          <Select
            value={fiscal.operation_nature || 'none'}
            onValueChange={(v) => set({ operation_nature: v === 'none' ? '' : v })}
          >
            <SelectTrigger id="fiscal-op-nature">
              <SelectValue placeholder="Selecione a natureza" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Não se aplica</SelectItem>
              {naturezaOptions(fiscal.operation_nature).map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Códigos: municipal, NBS, complementar, benefício, LC 116, indicador */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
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
        {/* Código indicador de operação (cIndOp, IBS/CBS — migration 0056) */}
        <div className="space-y-2">
          <Label htmlFor="fiscal-ind-op">Código indicador de operação</Label>
          <Select
            value={fiscal.operation_indicator || 'none'}
            onValueChange={(v) => set({ operation_indicator: v === 'none' ? '' : v })}
          >
            <SelectTrigger id="fiscal-ind-op">
              <SelectValue placeholder="Selecione o indicador" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Não se aplica</SelectItem>
              {opIndicatorOptions(fiscal.operation_indicator).map((o) => (
                <SelectItem key={o.code} value={o.code} className="text-xs">
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
    </div>
  )
}
