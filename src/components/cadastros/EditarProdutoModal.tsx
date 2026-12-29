import { useEffect, useState } from 'react'
import { Box, Wrench } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { SaveErrorPanel } from '@/components/cadastros/SaveErrorPanel'
import pb from '@/lib/pocketbase/client'
import { useToast } from '@/hooks/use-toast'
import type { ProductRecord } from '@/services/catalog'
import ServicoFiscalSections from '@/components/cadastros/ServicoFiscalSections'
import FiscalErrorBoundary from '@/components/cadastros/FiscalErrorBoundary'
import { reportClientError } from '@/lib/report-client-error'
import {
  emptyServicoFiscal,
  fiscalFromService,
  fiscalFieldsOf,
  type ServicoFiscalData,
} from '@/services/catalog'
import { getNfseEmitter } from '@/services/nfse'

type ItemKind = 'produto' | 'servico'

/**
 * Edição de produto/serviço da coleção `products` (catálogo do PDV).
 * Controlado pelo pai: abre quando `produto` está preenchido.
 * `fixedKind` fixa o tipo (telas separadas Produto×Serviço): o tipo não é
 * editável e os campos de estoque/NCM ficam ocultos para serviço.
 */
export function EditarProdutoModal({
  produto,
  open,
  onOpenChange,
  onSaved,
  fixedKind,
}: {
  produto: ProductRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
  fixedKind?: ItemKind
}) {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<unknown>(null)
  const [itemKind, setItemKind] = useState<ItemKind>('produto')
  // Dados fiscais do serviço (Dados fiscais + Impostos municipais).
  const [fiscal, setFiscal] = useState<ServicoFiscalData>(emptyServicoFiscal)
  /** Alíquota ISS padrão das configurações fiscais (botão 'Usar padrão'). */
  const [defaultIssRate, setDefaultIssRate] = useState<number | undefined>(undefined)

  useEffect(() => {
    if (produto) setItemKind(produto.item_kind === 'servico' ? 'servico' : 'produto')
  }, [produto])

  // Recarrega os dados fiscais salvos do serviço a cada item aberto.
  useEffect(() => {
    if (!open || !produto || (fixedKind ?? itemKind) !== 'servico') return
    setFiscal(fiscalFromService(produto))
    getNfseEmitter()
      .then((em) => setDefaultIssRate(Number(em?.iss_rate ?? 0) || 0))
      .catch(() => setDefaultIssRate(undefined))
  }, [open, produto, fixedKind, itemKind])

  if (!produto) return null

  const isServico = (fixedKind ?? itemKind) === 'servico'

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (saving) return
    const fd = new FormData(e.currentTarget)
    setSaving(true)
    setSaveError(null)
    try {
      await pb.collection('products').update(produto.id, {
        name: String(fd.get('nome') || '').trim(),
        sku: String(fd.get('sku') || ''),
        description: String(fd.get('ean') || ''),
        cost_price: Number(fd.get('costPrice')) || 0,
        price: Number(fd.get('preco')) || 0,
        stock: isServico ? 0 : Number(fd.get('estoque')) || 0,
        ncm: String(fd.get('ncm') || ''),
        nfe_cfop: String(fd.get('cfop') || '').trim(),
        item_kind: fixedKind ?? itemKind,
        ...(isServico ? fiscalFieldsOf(fiscal) : {}),
      })
      toast({
        title: isServico ? 'Serviço Atualizado' : 'Produto Atualizado',
        description: 'As alterações foram salvas com sucesso.',
        className: 'bg-emerald-50 border-emerald-200',
      })
      onSaved()
      onOpenChange(false)
    } catch (err) {
      console.error('Falha ao atualizar produto', err)
      // Vai para os logs do servidor (stream hooks): diagnóstico central.
      reportClientError(err, { context: 'EditarProdutoModal.handleSubmit' })
      // Painel persistente com a resposta completa do PocketBase (campos
      // reprovados + motivo), substituindo o toast "Erro" que desaparecia.
      setSaveError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={
          isServico
            ? // Serviço tem 3 seções fiscais: modal largo para os campos respirarem.
              'w-[calc(100vw-2rem)] sm:w-full sm:max-w-[860px] lg:max-w-[1100px] overflow-y-auto max-h-dvh'
            : 'sm:max-w-[600px] overflow-y-auto max-h-dvh'
        }
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            {isServico ? (
              <>
                <Wrench className="w-5 h-5" aria-hidden="true" /> Editar Serviço
              </>
            ) : (
              <>
                <Box className="w-5 h-5" aria-hidden="true" /> Editar Produto
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {isServico
              ? 'Atualize os dados do serviço. Serviços nunca movimentam estoque.'
              : 'Atualize os dados do item. Serviços não movimentam estoque no PDV.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label htmlFor="edit-nome">Descrição / Nome</Label>
            <Input id="edit-nome" name="nome" required defaultValue={produto.name} />
          </div>

          {fixedKind ? (
            // Tipo fixado pela tela (Produto × Serviço separadas): não editável.
            <input type="hidden" name="item_kind" value={fixedKind} />
          ) : (
            <div className="space-y-2">
              <Label htmlFor="edit-item-kind">Tipo</Label>
              <Select value={itemKind} onValueChange={(v) => setItemKind(v as ItemKind)}>
                <SelectTrigger id="edit-item-kind">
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
            {isServico ? null : (
              <div className="space-y-2">
                <Label htmlFor="edit-ean">Código de Barras (EAN/GTIN)</Label>
                <Input id="edit-ean" name="ean" defaultValue={produto.description || ''} />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="edit-sku">SKU / Referência Interna</Label>
              <Input id="edit-sku" name="sku" required defaultValue={produto.sku} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-cost">Preço de Custo (R$)</Label>
              <Input
                id="edit-cost"
                name="costPrice"
                type="number"
                step="0.01"
                defaultValue={produto.cost_price || 0}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-preco">Preço Base de Venda (R$)</Label>
              <Input
                id="edit-preco"
                name="preco"
                type="number"
                step="0.01"
                required
                defaultValue={produto.price || 0}
              />
            </div>
          </div>

          {isServico ? null : (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-estoque">Quantidade em Estoque</Label>
                <Input
                  id="edit-estoque"
                  name="estoque"
                  type="number"
                  required
                  defaultValue={produto.stock || 0}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-ncm">Código NCM</Label>
                <Input id="edit-ncm" name="ncm" defaultValue={produto.ncm || ''} />
              </div>
            </div>
          )}

          {isServico ? null : (
            <div className="space-y-2">
              <Label htmlFor="edit-cfop">CFOP Padrão (Venda)</Label>
              <Input
                id="edit-cfop"
                name="cfop"
                inputMode="numeric"
                maxLength={4}
                placeholder="Ex: 5102"
                defaultValue={produto.nfe_cfop || ''}
                onInput={(e) => {
                  // Máscara: só dígitos, máximo 4 (CFOP tem sempre 4).
                  const el = e.currentTarget
                  const digits = el.value.replace(/\D/g, '').slice(0, 4)
                  if (el.value !== digits) el.value = digits
                }}
              />
              <p className="text-xs text-muted-foreground">
                4 dígitos. Ex.: 5102 — Venda de mercadoria adquirida ou recebida de terceiro; 5405 —
                Venda de produção do estabelecimento.
              </p>
            </div>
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
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-accent text-white hover:bg-accent/90"
              aria-disabled={saving}
            >
              {saving ? 'Salvando…' : 'Salvar Alterações'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
