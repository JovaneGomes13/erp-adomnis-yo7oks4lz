import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  FileCheck,
  KeyRound,
  Loader2,
  Lock,
  Save,
  ShieldCheck,
  Upload,
} from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import {
  getNfeEmitterBundle,
  saveNfeEmitter,
  uploadNfeCertificate,
  setNfeCertificatePassword,
  type NfeEmitter,
  type NfeEmitterCert,
  emptyNfeEmitter,
} from '@/services/nfe-emitter'
import { fmtDate } from '@/lib/format'

interface NfeEmissorConfigProps {
  onSaved?: () => void
}

export default function NfeEmissorConfig({ onSaved }: NfeEmissorConfigProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [emitter, setEmitter] = useState<NfeEmitter>(emptyNfeEmitter(''))
  const [companyInfo, setCompanyInfo] = useState<{ razao_social?: string; cnpj?: string } | null>(
    null,
  )
  const [certificate, setCertificate] = useState<NfeEmitterCert | null>(null)
  const [hasSavedPassword, setHasSavedPassword] = useState(false)

  // Estados do upload de certificado
  const [certFile, setCertFile] = useState<File | null>(null)
  const [certPassword, setCertPassword] = useState('')
  const [changePassword, setChangePassword] = useState(false)
  const [savingCert, setSavingCert] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadData = async () => {
    try {
      setLoading(true)
      const bundle = await getNfeEmitterBundle()
      if (bundle.emitter) {
        setEmitter(bundle.emitter)
      }
      if (bundle.company) {
        setCompanyInfo(bundle.company)
      }
      setCertificate(bundle.certificate)
      setHasSavedPassword(bundle.certificate_saved_password)
    } catch (err) {
      console.error('Falha ao carregar emissor NFe:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const setField = (field: keyof NfeEmitter, val: any) => {
    setEmitter((prev) => ({ ...prev, [field]: val }))
  }

  const handleSaveEmitter = async () => {
    setSaving(true)
    try {
      const res = await saveNfeEmitter({
        emitter: {
          ambiente: emitter.ambiente,
          serie: Number(emitter.serie) || 1,
          proximo_numero: Number(emitter.proximo_numero) || 1,
          regime_tributario: emitter.regime_tributario || '1',
          crt: emitter.crt || '1',
          ie: emitter.ie || '',
          cst_padrao: emitter.cst_padrao || '',
          csosn_padrao: emitter.csosn_padrao || '102',
          origem_padrao: emitter.origem_padrao || '0',
          cfop_padrao: emitter.cfop_padrao || '5102',
          ncm_padrao: emitter.ncm_padrao || '',
          aliquota_icms_padrao: Number(emitter.aliquota_icms_padrao) || 0,
        },
      })
      if (res.emitter) {
        setEmitter((prev) => ({ ...prev, ...res.emitter }))
      }
      toast({
        title: 'Emissor NFe salvo',
        description: 'Parâmetros fiscais gravados com sucesso.',
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
      onSaved?.()
    } catch (err) {
      toast({
        title: 'Erro ao salvar emissor',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUploadCert = async () => {
    if (!certFile) {
      toast({
        title: 'Arquivo não selecionado',
        description: 'Selecione o arquivo .pfx do certificado digital.',
        variant: 'destructive',
      })
      return
    }
    if (!/\.(pfx|p12)$/i.test(certFile.name)) {
      toast({
        title: 'Formato inválido',
        description: 'O certificado deve estar no formato .pfx ou .p12.',
        variant: 'destructive',
      })
      return
    }

    setSavingCert(true)
    try {
      await uploadNfeCertificate(certFile, certPassword || undefined)
      toast({
        title: 'Certificado Digital A1 salvo',
        description: 'Arquivo .pfx vinculado com sucesso ao emissor de NFe.',
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
      setCertFile(null)
      setCertPassword('')
      setChangePassword(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
      await loadData()
      onSaved?.()
    } catch (err) {
      toast({
        title: 'Falha no envio do certificado',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setSavingCert(false)
    }
  }

  const handleChangePassword = async () => {
    if (!certPassword) {
      toast({
        title: 'Senha obrigatória',
        description: 'Digite a nova senha do certificado A1.',
        variant: 'destructive',
      })
      return
    }
    setSavingCert(true)
    try {
      await setNfeCertificatePassword(certPassword)
      toast({
        title: 'Senha do certificado atualizada',
        description: 'A nova senha foi gravada de forma cifrada com sucesso.',
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
      setCertPassword('')
      setChangePassword(false)
      await loadData()
    } catch (err) {
      toast({
        title: 'Erro ao atualizar senha',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setSavingCert(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Carregando configuração do emissor NFe...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 1. Dados Fiscais da Empresa e Parâmetros NFe */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-[#024756]" /> Dados do Emissor NFe (Produtos)
              </CardTitle>
              <CardDescription>
                Parâmetros fiscais e de numeração para emissão de Nota Fiscal Eletrônica (modelo
                55).
              </CardDescription>
            </div>
            <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
              Ambiente: Homologação (SEFAZ Ceará)
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Razão Social</Label>
              <Input
                value={companyInfo?.razao_social || emitter.razao_social || ''}
                disabled
                className="bg-muted text-muted-foreground"
              />
            </div>
            <div className="space-y-1">
              <Label>CNPJ</Label>
              <Input
                value={companyInfo?.cnpj || emitter.cnpj || ''}
                disabled
                className="bg-muted text-muted-foreground"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="nfe-serie">Série da NFe *</Label>
              <Input
                id="nfe-serie"
                type="number"
                min={1}
                value={emitter.serie}
                onChange={(e) => setField('serie', parseInt(e.target.value) || 1)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="nfe-proximo-numero">Próximo Número (Número Inicial) *</Label>
              <Input
                id="nfe-proximo-numero"
                type="number"
                min={1}
                value={emitter.proximo_numero}
                onChange={(e) => setField('proximo_numero', parseInt(e.target.value) || 1)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="nfe-regime">Regime Tributário *</Label>
              <Select
                value={emitter.regime_tributario}
                onValueChange={(val) => {
                  setField('regime_tributario', val)
                  setField('crt', val === '3' ? '3' : '1')
                }}
              >
                <SelectTrigger id="nfe-regime">
                  <SelectValue placeholder="Selecione o regime" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 — Simples Nacional</SelectItem>
                  <SelectItem value="2">2 — Simples Nacional (excesso sublimite)</SelectItem>
                  <SelectItem value="3">3 — Regime Normal (Lucro Presumido/Real)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="nfe-ie">Inscrição Estadual (IE)</Label>
              <Input
                id="nfe-ie"
                placeholder="Ex: 06.123456-7"
                value={emitter.ie}
                onChange={(e) => setField('ie', e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="nfe-cfop">CFOP Padrão de Venda</Label>
              <Input
                id="nfe-cfop"
                placeholder="Ex: 5102"
                value={emitter.cfop_padrao}
                onChange={(e) => setField('cfop_padrao', e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="nfe-csosn">CSOSN / CST Padrão</Label>
              <Input
                id="nfe-csosn"
                placeholder="Ex: 102"
                value={emitter.csosn_padrao}
                onChange={(e) => setField('csosn_padrao', e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSaveEmitter}
              disabled={saving}
              className="bg-[#024756] hover:bg-[#024756]/90 text-white"
            >
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" /> Salvar Configurações Fiscais
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 2. Certificado Digital A1 (.pfx) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" /> Certificado Digital A1 (.pfx)
          </CardTitle>
          <CardDescription>
            Utilizado para assinar o XML e autenticar mTLS na SEFAZ. A senha é cifrada no servidor
            (padrão NFS-e) e descartada — nunca é exibida em texto puro.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {certificate ? (
            <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-medium">
                    <FileCheck className="h-4 w-4 text-emerald-600" />
                    {certificate.cert_filename}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Enviado/atualizado em {fmtDate(certificate.updated)}
                    {certificate.cert_expires_at &&
                      ` • Válido até ${fmtDate(certificate.cert_expires_at)}`}
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="bg-emerald-50 text-emerald-800 border-emerald-200 self-start md:self-auto"
                >
                  Ativo para NFe
                </Badge>
              </div>

              {/* 0.0.375 — dados lidos do .pfx pelo backend (JS puro, sem openssl) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t text-sm">
                <div>
                  <div className="text-xs text-muted-foreground">Titular</div>
                  <div className="font-medium break-words">{certificate.titular || '—'}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">CNPJ do certificado</div>
                  <div className="font-medium break-words">{certificate.cnpj || '—'}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Validade</div>
                  <div className="font-medium">{certificate.validade || '—'}</div>
                </div>
              </div>

              {certificate.aviso && (
                <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{certificate.aviso}</span>
                </div>
              )}

              {/* Status da Senha */}
              <div className="pt-2 border-t flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <Lock className="h-4 w-4 text-muted-foreground" />
                  <span>Senha do certificado:</span>
                  <span className="font-mono text-muted-foreground">
                    {hasSavedPassword ? '••••••••' : '(não salva — exigida na emissão)'}
                  </span>
                </div>
                {!changePassword ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setChangePassword(true)
                      setCertPassword('')
                    }}
                  >
                    <KeyRound className="mr-1.5 h-3.5 w-3.5" /> Trocar Senha
                  </Button>
                ) : (
                  <div className="flex items-center gap-2">
                    <Label htmlFor="nfe-cert-new-pass" className="sr-only">
                      Nova senha do certificado A1
                    </Label>
                    <Input
                      id="nfe-cert-new-pass"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Nova senha do .pfx"
                      className="h-8 w-48 text-xs"
                      value={certPassword}
                      onChange={(e) => setCertPassword(e.target.value)}
                    />
                    <Button
                      size="sm"
                      onClick={handleChangePassword}
                      disabled={savingCert}
                      className="bg-[#024756] hover:bg-[#024756]/90 text-white h-8 text-xs"
                    >
                      {savingCert ? 'Salvando...' : 'Confirmar'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => {
                        setChangePassword(false)
                        setCertPassword('')
                      }}
                    >
                      Cancelar
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed p-6 text-center space-y-2">
              <ShieldCheck className="mx-auto h-8 w-8 text-muted-foreground/60" />
              <div className="text-sm font-medium">Nenhum certificado A1 vinculado à NFe</div>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Faça o upload do seu arquivo .pfx acompanhado da senha. O certificado ficará seguro
                para assinaturas eletrônicas das notas de produto.
              </p>
            </div>
          )}

          {/* Seção de Upload / Substituição */}
          <div className="pt-2 border-t space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="nfe-cert-file-input" className="text-sm font-medium">
                  {certificate
                    ? 'Substituir arquivo do certificado (.pfx)'
                    : 'Arquivo do certificado (.pfx) *'}
                </Label>
                <Input
                  id="nfe-cert-file-input"
                  ref={fileInputRef}
                  type="file"
                  accept=".pfx,.p12"
                  onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nfe-cert-password-input" className="text-sm font-medium">
                  Senha do certificado {certificate && '(opcional se já gravada)'}
                </Label>
                <Input
                  id="nfe-cert-password-input"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Senha do certificado .pfx"
                  value={certPassword}
                  onChange={(e) => setCertPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={handleUploadCert}
                disabled={savingCert || !certFile}
              >
                {savingCert ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />{' '}
                    {certificate ? 'Substituir Certificado' : 'Salvar Certificado'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
