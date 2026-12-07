import { useEffect, useRef, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { KeyRound, ShieldCheck, TriangleAlert, Upload } from 'lucide-react'
import {
  getNfseCertificate,
  saveNfseCertificate,
  type NfseCertificate,
} from '@/services/nfse-certificate'
import { testNfseCertificate } from '@/services/nfse-cert-test'
import { fmtDate } from '@/lib/format'
import pb from '@/lib/pocketbase/client'

/**
 * PARTE 1 — Certificado Digital A1 (.pfx) por empresa, dentro da seção NFS-e
 * da tela Empresa. A senha é digitada no upload, cifrada no backend
 * (password_enc, hidden) e NUNCA mais exibida — depois de salva, a tela mostra
 * apenas "••••••••" com botão "Trocar senha". Metadados (validade/titular)
 * aparecem quando o backend os extrai; hoje o parse do PKCS#12 fica para a
 * Parte 2 e a tela avisa isso.
 */
export default function NfseCertificadoA1Section({ companyId }: { companyId?: string }) {
  const { toast } = useToast()
  const [cert, setCert] = useState<NfseCertificate | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState('')
  const [changePassword, setChangePassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{
    ok: boolean
    etapa_falhou: string
    mensagem_openssl: string
  } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    getNfseCertificate(companyId)
      .then((c) => {
        if (!cancelled) setCert(c)
      })
      .catch((e: any) => {
        if (!cancelled) setError(e?.message ?? 'Erro ao carregar o certificado')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [companyId])

  const handleSave = async () => {
    if (!file) {
      toast({
        title: 'Selecione o arquivo .pfx do certificado',
        variant: 'destructive',
      })
      return
    }
    if (!/\.(pfx|p12)$/i.test(file.name)) {
      toast({
        title: 'Arquivo inválido',
        description: 'Selecione um arquivo de certificado A1 (.pfx ou .p12).',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    try {
      const saved = await saveNfseCertificate(companyId, {
        file,
        password: password || undefined,
      })
      setCert(saved)
      setFile(null)
      setPassword('')
      setChangePassword(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
      toast({ title: 'Certificado Digital A1 salvo' })
    } catch (e: any) {
      toast({
        title: 'Erro ao salvar o certificado',
        description: e?.message ?? String(e),
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async () => {
    if (!cert) return
    if (!password) {
      toast({ title: 'Digite a nova senha', variant: 'destructive' })
      return
    }
    // Null-safe (fix 0.0.182): um update que falhou no backend pode deixar o
    // registro sem cert_file — montar a URL com undefined quebrava o render
    // da tela inteira (ErrorBoundary). Aqui o caso é tratado como erro de UI,
    // nunca como crash.
    const certId = cert?.id
    const certFile = cert?.cert_file || ''
    if (!certId || !certFile) {
      toast({
        title: 'Certificado sem arquivo gravado',
        description:
          'Reenvie o arquivo .pfx em "Substituir certificado" junto com a senha para completar o cadastro.',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    try {
      // Reenvia o MESMO arquivo que o PocketBase já guarda (o file field é
      // obrigatório em update no schema 0058) — nada é reprocessado.
      const url = `${import.meta.env.VITE_POCKETBASE_URL}/api/files/nfse_certificates/${certId}/${certFile}?token=${pb.authStore.token}`
      const blob = await fetch(url).then((r) => {
        if (!r.ok) throw new Error('Não foi possível ler o arquivo atual do certificado')
        return r.blob()
      })
      const sameFile = new File([blob], cert.cert_filename || certFile, {
        type: 'application/x-pkcs12',
      })
      const saved = await saveNfseCertificate(companyId, {
        file: sameFile,
        password,
      })
      setCert(saved)
      setPassword('')
      setChangePassword(false)
      toast({ title: 'Senha do certificado atualizada' })
    } catch (e: any) {
      toast({
        title: 'Erro ao trocar a senha',
        description: e?.message ?? String(e),
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleTestCertificate = async () => {
    if (!companyId) {
      toast({
        title: 'Empresa não identificada',
        description: 'Recarregue a tela e tente de novo.',
        variant: 'destructive',
      })
      return
    }
    setTesting(true)
    setTestResult(null)
    try {
      const result = await testNfseCertificate(companyId)
      setTestResult(result)
      if (result.ok) {
        toast({ title: 'Certificado válido — senha correta' })
      } else {
        toast({
          title: 'O teste do certificado falhou',
          description: result.mensagem_openssl,
          variant: 'destructive',
        })
      }
    } catch (e: any) {
      setTestResult({
        ok: false,
        etapa_falhou: 'requisicao',
        mensagem_openssl: e?.message ?? String(e),
      })
      toast({
        title: 'O teste do certificado falhou',
        description: e?.message ?? String(e),
        variant: 'destructive',
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5" /> Certificado Digital A1
        </CardTitle>
        <CardDescription>
          Certificado .pfx usado para a transmissão direta de NFS-e ao Emissor Nacional
          (nfse.gov.br). A senha é armazenada cifrada no servidor e nunca mais é exibida.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <p className="text-sm text-destructive">{error}</p>}

        {loading ? (
          <p className="text-sm text-muted-foreground">Carregando certificado...</p>
        ) : !cert ? (
          <p className="text-sm text-muted-foreground">
            Nenhum certificado cadastrado para esta empresa.
          </p>
        ) : (
          <div className="space-y-2 rounded-md border bg-muted/40 p-3 text-sm">
            <p>
              <span className="font-medium">Arquivo:</span>{' '}
              {cert.cert_filename || cert.cert_file || '(arquivo pendente de reenvio)'}
            </p>
            {cert.cert_expires_at && (
              <p>
                <span className="font-medium">Válido até:</span> {fmtDate(cert.cert_expires_at)}
              </p>
            )}
            {cert.cert_subject_name && (
              <p>
                <span className="font-medium">Titular:</span> {cert.cert_subject_name}
              </p>
            )}
            {cert.cert_subject_cnpj && (
              <p>
                <span className="font-medium">CNPJ do titular:</span> {cert.cert_subject_cnpj}
              </p>
            )}
            <p>
              <span className="font-medium">Senha:</span>{' '}
              <span className="tracking-widest" aria-hidden="true">
                ••••••••
              </span>{' '}
              <span className="sr-only">Senha já cadastrada, não exibida</span>
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto p-0 align-baseline"
                onClick={() => setChangePassword((v) => !v)}
              >
                <KeyRound className="mr-1 h-3 w-3" /> Trocar senha
              </Button>
            </p>
            {cert.parse_ok === false && cert.parse_error && (
              <p className="flex items-start gap-1 text-xs text-muted-foreground">
                <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0" />
                {cert.parse_error}
              </p>
            )}
            {!cert.cert_file && (
              <p className="flex items-start gap-1 text-xs text-muted-foreground">
                <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0" />O arquivo do certificado não
                ficou gravado no servidor (falha de salvamento anterior) — reenvie o .pfx e a senha
                para completar o cadastro.
              </p>
            )}
          </div>
        )}

        {cert && changePassword && (
          <div className="space-y-2 max-w-sm">
            <Label htmlFor="cert-new-password">Nova senha do certificado</Label>
            <Input
              id="cert-new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite a nova senha do .pfx"
            />
            <Button type="button" size="sm" disabled={saving} onClick={handleChangePassword}>
              {saving ? 'Salvando...' : 'Salvar nova senha'}
            </Button>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="cert-file">
            {cert ? 'Substituir certificado (.pfx)' : 'Arquivo do certificado (.pfx)'}
          </Label>
          <Input
            id="cert-file"
            ref={fileInputRef}
            type="file"
            accept=".pfx,.p12,application/x-pkcs12"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <p className="text-xs text-muted-foreground">
            Formato A1 (.pfx ou .p12), até 5&nbsp;MB. O arquivo fica armazenado no servidor
            vinculado à empresa.
          </p>
        </div>

        <div className="space-y-2 max-w-sm">
          <Label htmlFor="cert-password">
            {cert && !changePassword
              ? 'Senha (só para substituir o certificado)'
              : 'Senha do certificado'}
          </Label>
          <Input
            id="cert-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          <p className="text-xs text-muted-foreground">
            Usada apenas no upload. Depois de salva, o ERP não a exibe novamente.
          </p>
        </div>

        <Button type="button" disabled={saving} onClick={handleSave}>
          <Upload className="mr-2 h-4 w-4" />
          {saving ? 'Salvando...' : cert ? 'Substituir certificado' : 'Salvar certificado'}
        </Button>

        {cert && (
          <div className="space-y-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={testing}
              onClick={handleTestCertificate}
            >
              <ShieldCheck className="mr-2 h-4 w-4" />
              {testing ? 'Testando...' : 'Testar certificado'}
            </Button>
            <p className="text-xs text-muted-foreground">
              Valida o arquivo .pfx e a senha no servidor (mesma conversão openssl da transmissão) —
              sem transmitir nada ao Emissor Nacional e sem gastar uma nota.
            </p>
            {testResult && (
              <div
                role="status"
                className={
                  testResult.ok
                    ? 'rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-900 dark:border-green-900 dark:bg-green-950 dark:text-green-100'
                    : 'rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive'
                }
              >
                <p className="font-medium">
                  {testResult.ok
                    ? 'Certificado válido — senha correta'
                    : 'O teste do certificado falhou'}
                </p>
                {testResult.mensagem_openssl && <p>{testResult.mensagem_openssl}</p>}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
