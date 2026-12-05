import { useEffect, useState } from 'react'
import { Building2, Save, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { getNfseEmitter, saveNfseEmitter, type NfseEmitter } from '@/services/nfse'

const EMPTY: Partial<NfseEmitter> = {
  razao_social: '',
  cnpj: '',
  im: '',
  regime: 'Simples Nacional',
  iss_rate: 2,
  iss_retention_rate: 0,
  endereco: '',
  email: '',
  ambiente: 'Homologação',
  cnae: '',
}

export default function NfseEmissorConfig({ onSaved }: { onSaved?: () => void }) {
  const { toast } = useToast()
  const [form, setForm] = useState<Partial<NfseEmitter>>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [emitterId, setEmitterId] = useState<string | null>(null)

  useEffect(() => {
    getNfseEmitter()
      .then((e) => {
        if (e) {
          setEmitterId(e.id)
          setForm(e)
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  const set = (name: string, value: any) => setForm((p) => ({ ...p, [name]: value }))

  const handleSave = async () => {
    if (!form.razao_social || !form.cnpj) {
      toast({
        title: 'Atenção',
        description: 'Razão social e CNPJ são obrigatórios.',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    try {
      const saved = await saveNfseEmitter({ ...form, id: emitterId ?? undefined } as any)
      setEmitterId(saved.id)
      setForm(saved)
      onSaved?.()
      toast({
        title: 'Configuração salva',
        description: 'Os dados do emissor serão usados nas próximas emissões de NFS-e.',
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err?.message ?? 'Falha ao gravar a configuração do emissor.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8 text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Carregando configuração do emissor...
      </div>
    )
  }

  return (
    <Card className="border-[#e6e6e6]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-accent" /> Dados do Emitente (Prestador)
        </CardTitle>
        <CardDescription>
          Configuração da empresa prestadora para emissão de NFS-e (Padrão Nacional). Estes dados
          alimentam as próximas emissões.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 md:col-span-2">
            <Label>Razão Social *</Label>
            <Input
              value={form.razao_social ?? ''}
              onChange={(e) => set('razao_social', e.target.value)}
              placeholder="Nome empresarial da empresa"
            />
          </div>
          <div className="space-y-2">
            <Label>CNPJ *</Label>
            <Input
              value={form.cnpj ?? ''}
              onChange={(e) => set('cnpj', e.target.value)}
              placeholder="00.000.000/0000-00"
            />
          </div>
          <div className="space-y-2">
            <Label>Inscrição Municipal</Label>
            <Input value={form.im ?? ''} onChange={(e) => set('im', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>CNAE principal</Label>
            <Input
              value={form.cnae ?? ''}
              onChange={(e) => set('cnae', e.target.value)}
              placeholder="Ex.: 6201-5/01 — Desenvolvimento de software"
              aria-describedby="cnae-help"
            />
            <p id="cnae-help" className="text-xs text-muted-foreground">
              Usado pelo cadastro de serviços (toggle &quot;Utilizar o CNAE principal&quot;).
            </p>
          </div>
          <div className="space-y-2">
            <Label>Regime Tributário</Label>
            <Select
              value={form.regime ?? 'Simples Nacional'}
              onValueChange={(v) => set('regime', v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Simples Nacional">Simples Nacional</SelectItem>
                <SelectItem value="Lucro Presumido">Lucro Presumido</SelectItem>
                <SelectItem value="Lucro Real">Lucro Real</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Ambiente Fiscal</Label>
            <Select
              value={form.ambiente ?? 'Homologação'}
              onValueChange={(v) => set('ambiente', v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Homologação">Homologação</SelectItem>
                <SelectItem value="Produção">Produção</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Alíquota municipal de ISS (%)</Label>
            <Input
              type="number"
              step="0.01"
              value={form.iss_rate ?? ''}
              onChange={(e) => set('iss_rate', Number(e.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label>Taxa de ISS retido — padrão (%)</Label>
            <Input
              type="number"
              step="0.01"
              value={form.iss_retention_rate ?? ''}
              onChange={(e) => set('iss_retention_rate', Number(e.target.value))}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Endereço</Label>
            <Input
              value={form.endereco ?? ''}
              onChange={(e) => set('endereco', e.target.value)}
              placeholder="Logradouro, número, bairro, cidade/UF, CEP"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>E-mail</Label>
            <Input
              type="email"
              value={form.email ?? ''}
              onChange={(e) => set('email', e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <strong>Ponto de integração:</strong> a transmissão real ao Padrão Nacional NFS-e
          (CGNFS-e) ainda não está implementada. As notas são gravadas com o payload completo do DPS
          e status <em>pronta_para_transmissao</em>. Nenhuma transmissão é simulada.
        </div>

        <div className="flex justify-end pt-2">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-[#024756] hover:bg-[#024756]/90 text-white"
          >
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Salvar Configuração
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
