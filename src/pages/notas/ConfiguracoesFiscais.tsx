import { useState, useRef, useEffect } from 'react'
import { Building, Save, ShieldCheck, Eye, EyeOff, Loader2, Activity } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import useFiscalStore, { updateFiscalConfig } from '@/stores/useFiscalStore'

export default function ConfiguracoesFiscais() {
  const { config } = useFiscalStore()
  const { toast } = useToast()

  const fileInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState(config)
  const [showPassword, setShowPassword] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isTesting, setIsTesting] = useState(false)

  useEffect(() => {
    setFormData(config)
  }, [config])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0]
      setFormData((prev) => ({ ...prev, certificado: file.name, certificadoSenha: '' }))
      toast({
        title: 'Certificado Carregado',
        description: `O arquivo ${file.name} foi selecionado. Insira a senha e clique em Salvar.`,
      })
    }
  }

  const handleTestConnection = async () => {
    if (!formData.certificado || !formData.certificadoSenha) {
      toast({
        title: 'Atenção',
        description: 'É necessário um certificado e uma senha para testar a conexão.',
        variant: 'destructive',
      })
      return
    }

    setIsTesting(true)
    // Simulando handshake com a SEFAZ
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setIsTesting(false)

    if (
      formData.certificadoSenha === 'senha_segura_123' ||
      formData.certificadoSenha === '123456'
    ) {
      toast({
        title: 'Conexão estabelecida com sucesso!',
        description: 'O certificado está pronto para uso e a SEFAZ respondeu ao handshake.',
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
    } else {
      toast({
        title: 'Falha na Autenticação',
        description: 'Senha incorreta, certificado inválido ou falha na comunicação com SEFAZ.',
        variant: 'destructive',
      })
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    // Simulando tempo de resposta do servidor
    await new Promise((resolve) => setTimeout(resolve, 1000))
    updateFiscalConfig(formData)
    setIsSaving(false)
    toast({
      title: 'Configurações Salvas',
      description: 'Seu perfil fiscal e certificado foram atualizados com sucesso.',
      className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    })
  }

  const isSaveDisabled = !!(formData.certificado && !formData.certificadoSenha) || isSaving

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Configurações Fiscais</h1>
        <p className="text-muted-foreground">
          Gerencie os dados da sua empresa para emissão de NFe e NFSe.
        </p>
      </div>

      <div className="grid gap-6">
        <Card className="border-[#e6e6e6]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building className="h-5 w-5 text-accent" /> Dados da Empresa Emissora
            </CardTitle>
            <CardDescription>
              Essas informações sairão no cabeçalho das suas notas fiscais.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 md:col-span-2">
                <Label>Razão Social</Label>
                <Input name="razaoSocial" value={formData.razaoSocial} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <Label>CNPJ</Label>
                <Input name="cnpj" value={formData.cnpj} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <Label>Regime Tributário</Label>
                <Select
                  value={formData.regime}
                  onValueChange={(val: any) => setFormData((p) => ({ ...p, regime: val }))}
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
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#e6e6e6]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" /> Ambiente e Certificado Digital
            </CardTitle>
            <CardDescription>
              Configure o ambiente de emissão e as credenciais do seu certificado para assinatura
              digital.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label className="text-base font-semibold text-[#024756]">Ambiente de Emissão</Label>
              <RadioGroup
                value={formData.ambiente}
                onValueChange={(val) => setFormData((p) => ({ ...p, ambiente: val as any }))}
                className="flex flex-col space-y-2"
              >
                <div className="flex items-center space-x-2 bg-muted/30 p-3 rounded-md border border-[#e6e6e6]">
                  <RadioGroupItem value="Homologação" id="homologacao" />
                  <div className="space-y-1">
                    <Label htmlFor="homologacao" className="font-medium cursor-pointer">
                      Ambiente de Homologação (Sandbox)
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Notas emitidas sem valor fiscal. Ideal para testes de integração.
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2 bg-muted/30 p-3 rounded-md border border-[#e6e6e6]">
                  <RadioGroupItem value="Produção" id="producao" />
                  <div className="space-y-1">
                    <Label htmlFor="producao" className="font-medium cursor-pointer">
                      Ambiente de Produção
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Notas reais com validade jurídica e transmissão para a SEFAZ.
                    </p>
                  </div>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-4 pt-4 border-t border-[#e6e6e6]">
              <Label className="text-base font-semibold text-[#024756]">
                Certificado Digital A1/A3
              </Label>
              <div className="bg-muted/50 p-4 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border border-[#e6e6e6]">
                <div>
                  <p className="font-medium">Certificado Instalado</p>
                  <p className="text-sm text-muted-foreground">
                    {formData.certificado || 'Nenhum certificado instalado'}
                  </p>
                </div>
                <input
                  type="file"
                  accept=".pfx,.p12"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                />
                <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                  Substituir Certificado A1/A3
                </Button>
              </div>

              <div className="max-w-md space-y-2">
                <Label>Senha do Certificado</Label>
                <div className="relative">
                  <Input
                    name="certificadoSenha"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.certificadoSenha || ''}
                    onChange={handleChange}
                    placeholder="Digite a senha"
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-muted-foreground"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                {!formData.certificadoSenha && formData.certificado && (
                  <p className="text-sm text-destructive">
                    A senha é obrigatória quando um certificado está presente.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-[#e6e6e6]">
              <Label className="text-base font-semibold text-[#024756]">
                Credenciais NFC-e (Consumidor Final)
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>ID do Token (CSC)</Label>
                  <Input
                    name="cscId"
                    value={formData.cscId || ''}
                    onChange={handleChange}
                    placeholder="Ex: 000001"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Código Alfanumérico (CSC)</Label>
                  <Input
                    name="csc"
                    value={formData.csc || ''}
                    onChange={handleChange}
                    type="password"
                    placeholder="******"
                  />
                </div>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row justify-between items-center border-t border-[#e6e6e6] gap-4">
              <Button
                variant="outline"
                onClick={handleTestConnection}
                disabled={!formData.certificado || !formData.certificadoSenha || isTesting}
                className="w-full sm:w-auto text-[#024756] hover:text-[#024756] hover:bg-[#024756]/10 border-[#024756]/30"
              >
                {isTesting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Activity className="mr-2 h-4 w-4" />
                )}
                Testar Conexão com SEFAZ
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaveDisabled}
                className="w-full sm:w-auto bg-[#024756] hover:bg-[#024756]/90 text-white"
              >
                {isSaving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Salvar Configurações
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
