import { useState } from 'react'
import { Building2, Key, FileSignature, Save } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import useNfceStore, { updateNfceConfig } from '@/stores/useNfceStore'

export function ConfiguracoesNfce() {
  const { config } = useNfceStore()
  const [formData, setFormData] = useState(config)
  const [certFile, setCertFile] = useState<File | null>(null)
  const { toast } = useToast()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((p) => ({ ...p, [e.target.name]: e.target.value }))
  }

  const handleSave = () => {
    updateNfceConfig({
      ...formData,
      certificateName: certFile ? certFile.name : formData.certificateName,
    })
    toast({
      title: 'Configurações Salvas',
      description: 'Dados fiscais atualizados com sucesso para emissão de NFC-e.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  return (
    <div className="grid gap-6 animate-fade-in-up">
      <Card className="border-[#e6e6e6]">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Building2 className="h-5 w-5 text-[#024756]" /> Dados da Empresa (Emitente)
          </CardTitle>
          <CardDescription>Informações fiscais obrigatórias para emissão de NFC-e.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>CNPJ</Label>
            <Input
              name="cnpj"
              value={formData.cnpj}
              onChange={handleChange}
              placeholder="00.000.000/0000-00"
            />
          </div>
          <div className="space-y-2">
            <Label>Razão Social</Label>
            <Input name="razaoSocial" value={formData.razaoSocial} onChange={handleChange} />
          </div>
          <div className="space-y-2">
            <Label>Inscrição Estadual (IE)</Label>
            <Input name="ie" value={formData.ie} onChange={handleChange} />
          </div>
          <div className="space-y-2">
            <Label>Inscrição Municipal (IM)</Label>
            <Input name="im" value={formData.im} onChange={handleChange} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Endereço Completo</Label>
            <Input name="endereco" value={formData.endereco} onChange={handleChange} />
          </div>
        </CardContent>
      </Card>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Key className="h-5 w-5 text-amber-500" /> Código de Segurança (CSC)
          </CardTitle>
          <CardDescription>
            O CSC (Token) é necessário para gerar o QR Code da NFC-e.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>ID do Token (CSC)</Label>
            <Input
              name="cscId"
              value={formData.cscId}
              onChange={handleChange}
              placeholder="Ex: 000001"
            />
          </div>
          <div className="space-y-2">
            <Label>Código Alfanumérico (CSC)</Label>
            <Input
              name="csc"
              value={formData.csc}
              onChange={handleChange}
              type="password"
              placeholder="******"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileSignature className="h-5 w-5 text-blue-500" /> Certificado Digital A1
          </CardTitle>
          <CardDescription>
            Faça o upload do seu certificado .pfx/.p12 e informe a senha.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Arquivo do Certificado (.pfx/.p12)</Label>
              <Input
                type="file"
                accept=".pfx,.p12"
                onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                className="cursor-pointer"
              />
              {formData.certificateName && !certFile && (
                <p className="text-xs text-emerald-600 mt-1">
                  Certificado Atual: {formData.certificateName}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Senha do Certificado</Label>
              <Input
                name="certificatePassword"
                value={formData.certificatePassword || ''}
                onChange={handleChange}
                type="password"
              />
            </div>
          </div>
          <div className="pt-6 flex justify-end">
            <Button onClick={handleSave} className="bg-[#024756] hover:bg-[#024756]/90 text-white">
              <Save className="w-4 h-4 mr-2" /> Salvar Configurações
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
