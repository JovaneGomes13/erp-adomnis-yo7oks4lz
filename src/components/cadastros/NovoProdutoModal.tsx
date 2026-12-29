import { useEffect, useRef, useState } from 'react'
import { Plus, Box, Wrench } from 'lucide-react'
import { SaveErrorPanel } from '@/components/cadastros/SaveErrorPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import ServicoFiscalSections from '@/components/cadastros/ServicoFiscalSections'
import FiscalErrorBoundary from '@/components/cadastros/FiscalErrorBoundary'
import { emptyServicoFiscal, fiscalFieldsOf, type ServicoFiscalData } from '@/services/catalog'
import { getNfseEmitter } from '@/services/nfse'
import { useServicoDraft, restoreDraftIntoDom } from '@/hooks/use-servico-draft'

type NovoProdutoModalProps = {
  /** Pode lançar: em caso de erro de validação o modal mostra o painel do servidor e mantém o rascunho. Idealmente resolve com o registro criado (usado pelo onSaved). */
  onSave: (data: any) => void | Promise<unknown>
  /** Fixa o tipo do item: 'produto' esconde estoque? não — esconde nada e envia produto; 'servico' omite campos de estoque/NCM e envia servico. */
  kind?: 'produto' | 'servico'
  /**
   * Controlado: quando informado, o pai controla a abertura (Dialog sobreposto
   * em outro modal, ex.: venda de serviços) e o DialogTrigger não é renderizado.
   */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Chamado após a gravação persistir, com o registro retornado por onSave. */
  onSaved?: (record: unknown) => void
}

export function NovoProdutoModal({
  onSave,
  kind = 'produto',
  open: openProp,
  onOpenChange: onOpenChangeProp,
  onSaved,
}: NovoProdutoModalProps) {
  const [openState, setOpenState] = useState(false)
  // Controlado quando o pai passa `open` (trigger interno só no modo autônomo).
  const isControlled = openProp !== undefined
  const open = isControlled ? openProp : openState
  const setOpen = (o: boolean) => {
    if (isControlled) onOpenChangeProp?.(o)
    else setOpenState(o)
  }
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<unknown>(null)
  const isServico = kind === 'servico'

  // Dados fiscais do serviço (seções Dados fiscais + Impostos municipais).
  const [fiscal, setFiscal] = useState<ServicoFiscalData>(emptyServicoFiscal)
  /** Alíquota ISS padrão das configurações fiscais (botão 'Usar padrão'). */
  const [defaultIssRate, setDefaultIssRate] = useState<number | undefined>(undefined)

  // Rascunho do formulário de SERVIÇO (localStorage): restaura o que o
  // usuário já digitou se o modal reabrir (inclusive após crash/recarga) e
  // limpa após salvar com sucesso. Nada muda para kind='produto'.
  const formRef = useRef<HTMLFormElement | null>(null)
  const {
    setValues: setDraftValues,
    read: readDraftValues,
    clear: clearDraft,
  } = useServicoDraft({
    enabled: isServico && open,
  })

  // Ao abrir o modal de serviço: restaura o rascunho no DOM (defaults +
  // valores salvos) e carrega o padrão de ISS das configurações fiscais
  // (nfse_emitters.iss_rate). Sem rascunho, campos ficam nos defaults.
  useEffect(() => {
    if (!open || !isServico) return
    setSaveError(null)
    const saved = readDraftValues()
    if (saved && Object.keys(saved).length > 0) restoreDraftIntoDom(formRef.current, saved)
    setFiscal(emptyServicoFiscal())
    getNfseEmitter()
      .then((em) => setDefaultIssRate(Number(em?.iss_rate ?? 0) || 0))
      .catch(() => setDefaultIssRate(undefined))
  }, [open, isServico])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (saving) return
    const formData = new FormData(e.currentTarget)
    setSaving(true)
    setSaveError(null)
    try {
      const saved = await onSave({
        nome: formData.get('nome'),
        ean: formData.get('ean'),
        sku: formData.get('sku'),
        um: formData.get('um'),
        status: formData.get('status'),
        estoque: isServico ? 0 : parseInt(formData.get('estoque') as string) || 0,
        minStock: isServico ? 0 : parseInt(formData.get('minStock') as string) || 5,
        costPrice: parseFloat(formData.get('costPrice') as string) || 0,
        preco: parseFloat(formData.get('preco') as string) || 0,
        ncm: formData.get('ncm'),
        cfop: formData.get('cfop'),
        csosn: formData.get('csosn'),
        pisCofins: formData.get('pisCofins'),
        item_kind: kind,
        // Serviço: payload pronto dos campos fiscais (0054) — o pai espalha.
        ...(isServico ? { fiscal: fiscalFieldsOf(fiscal) } : {}),
      })
      // Rascunho só sai quando a gravação de fato persistiu.
      clearDraft()
      onSaved?.(saved)
      setOpen(false)
    } catch (err) {
      // Erro de validação do PocketBase: painel persistente com campos
      // reprovados + resposta completa (copiável). Rascunho PRESERVADO.
      setSaveError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          {isServico ? (
            <Button className="bg-accent text-white hover:bg-accent/90 shadow-sm">
              <Plus className="mr-2 h-4 w-4" /> Novo Serviço
            </Button>
          ) : (
            <Button className="bg-accent text-white hover:bg-accent/90 shadow-sm">
              <Plus className="mr-2 h-4 w-4" /> Novo Produto
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent
        className={
          isServico
            ? // Serviço tem 3 seções fiscais: modal largo para os campos respirarem.
              'w-[calc(100vw-2rem)] sm:w-full sm:max-w-[860px] lg:max-w-[1100px] overflow-y-auto max-h-dvh'
            : 'sm:max-w-[600px] overflow-y-auto max-h-screen'
        }
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            {isServico ? (
              <>
                <Wrench className="w-5 h-5" /> Cadastro de Serviço
              </>
            ) : (
              <>
                <Box className="w-5 h-5" /> Cadastro de Produto
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {isServico
              ? 'Serviços têm preço e categoria de receita, mas nunca movimentam estoque.'
              : 'Preencha os dados técnicos para emissão de NFe e controle de estoque.'}
          </DialogDescription>
        </DialogHeader>
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          onChange={isServico ? () => setDraftValues(formRef.current) : undefined}
          className="space-y-4 mt-2"
        >
          <div className="space-y-2">
            <Label>
              {isServico ? 'Descrição / Nome do Serviço' : 'Descrição / Nome do Produto'}
            </Label>
            <Input
              name="nome"
              required
              placeholder={isServico ? 'Ex: Instalação de equipamento' : 'Ex: Servidor Rack 1U'}
            />
          </div>

          {isServico ? (
            // Tipo fixo em 'servico': sem seletor, sem estoque, sem NCM/CFOP.
            <input type="hidden" name="item_kind" value="servico" />
          ) : (
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select name="item_kind" defaultValue="produto">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="produto">Produto (controla estoque)</SelectItem>
                  <SelectItem value="servico">Serviço (sem estoque)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {!isServico && (
              <div className="space-y-2">
                <Label>Código de Barras (EAN/GTIN)</Label>
                <Input name="ean" placeholder="789..." />
              </div>
            )}
            <div className="space-y-2">
              <Label>SKU / Referência Interna</Label>
              <Input name="sku" placeholder={isServico ? 'SRV-000' : 'PRD-000'} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Unidade de Medida (UM)</Label>
              <Select name="um" defaultValue="UN">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UN">Unidade (UN)</SelectItem>
                  <SelectItem value="KG">Quilo (KG)</SelectItem>
                  <SelectItem value="M">Metro (M)</SelectItem>
                  <SelectItem value="CX">Caixa (CX)</SelectItem>
                  <SelectItem value="PCT">Pacote (PCT)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Situação</Label>
              <Select name="status" defaultValue="Ativo">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ativo">Ativo</SelectItem>
                  <SelectItem value="Inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Preço de Custo (R$)</Label>
              <Input name="costPrice" type="number" step="0.01" placeholder="0,00" />
            </div>
            <div className="space-y-2">
              <Label>Preço Base de Venda (R$)</Label>
              <Input name="preco" type="number" step="0.01" required placeholder="0,00" />
            </div>
          </div>

          {!isServico && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Quantidade em Estoque</Label>
                  <Input name="estoque" type="number" required defaultValue="0" />
                </div>
                <div className="space-y-2">
                  <Label>Estoque Mínimo (Alerta)</Label>
                  <Input name="minStock" type="number" required defaultValue="5" />
                </div>
              </div>

              <div className="space-y-3 bg-muted/30 p-4 rounded-lg border border-border mt-4">
                <h4 className="text-sm font-semibold text-[#024756]">
                  Configuração Tributária (NFe/PDV)
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Código NCM</Label>
                    <Input name="ncm" placeholder="0000.00.00" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="novo-cfop">CFOP Padrão (Venda)</Label>
                    <Input
                      id="novo-cfop"
                      name="cfop"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="Ex: 5102"
                      defaultValue="5102"
                      onInput={(e) => {
                        // Máscara: só dígitos, máximo 4 (CFOP tem sempre 4).
                        const el = e.currentTarget
                        const digits = el.value.replace(/\D/g, '').slice(0, 4)
                        if (el.value !== digits) el.value = digits
                      }}
                    />
                    <p className="text-xs text-muted-foreground">
                      4 dígitos. Ex.: 5102 — Venda de mercadoria adquirida ou recebida de terceiro;
                      5405 — Venda de produção do estabelecimento.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>CSOSN / CST (ICMS)</Label>
                    <Input name="csosn" placeholder="Ex: 102 (Simples)" defaultValue="102" />
                  </div>
                  <div className="space-y-2">
                    <Label>PIS/COFINS</Label>
                    <Input name="pisCofins" placeholder="Ex: 99" defaultValue="99" />
                  </div>
                </div>
              </div>
            </>
          )}

          {isServico && (
            <FiscalErrorBoundary>
              <ServicoFiscalSections
                fiscal={fiscal}
                onChange={setFiscal}
                defaultIssRate={defaultIssRate}
              />
            </FiscalErrorBoundary>
          )}

          {saveError !== null && (
            <SaveErrorPanel
              error={saveError}
              title={isServico ? 'Falha ao salvar serviço' : 'Falha ao salvar produto'}
            />
          )}

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-accent text-white hover:bg-accent/90"
              aria-disabled={saving}
            >
              {saving ? 'Salvando…' : isServico ? 'Salvar Serviço' : 'Salvar Produto'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
