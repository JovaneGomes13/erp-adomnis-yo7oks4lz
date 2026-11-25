import { useCallback, useEffect, useState } from 'react'
import { FileText, Loader2, Settings2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getNfseEmitter, getNfseNotes, type NfseEmitter } from '@/services/nfse'
import NfseEmissorConfig from '@/components/notas/NfseEmissorConfig'
import NfseForm from '@/components/notas/NfseForm'
import NfseEmitidasList from '@/components/notas/NfseEmitidasList'
import NfseImportXmlDialog from '@/components/notas/NfseImportXmlDialog'

export default function EmitirNFSe() {
  const [tab, setTab] = useState<'emitir' | 'notas' | 'config'>('emitir')
  const [emitter, setEmitter] = useState<NfseEmitter | null>(null)
  const [noteCount, setNoteCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [importOpen, setImportOpen] = useState(false)

  const reload = useCallback(() => {
    setLoading(true)
    Promise.all([getNfseEmitter(), getNfseNotes()])
      .then(([em, ns]) => {
        setEmitter(em)
        setNoteCount((ns || []).filter((n) => n.status !== 'em_digitacao').length)
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Emitir NFS-e</h1>
          <p className="text-muted-foreground">
            Nota Fiscal de Serviço eletrônica — Padrão Nacional (CGNFS-e).
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={tab === 'emitir' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setTab('emitir')
              reload()
            }}
          >
            <FileText className="mr-2 h-4 w-4" /> Emitir
          </Button>
          <Button
            variant={tab === 'notas' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTab('notas')}
          >
            Notas emitidas
            {noteCount !== null && noteCount > 0 && (
              <span className="ml-1.5 rounded-full bg-[#024756]/10 px-1.5 text-xs font-medium text-[#024756]">
                {noteCount}
              </span>
            )}
          </Button>
          <Button
            variant={tab === 'config' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTab('config')}
          >
            <Settings2 className="mr-2 h-4 w-4" /> Emissor
          </Button>
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center p-8 text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Carregando...
        </div>
      )}

      {!loading && tab === 'config' && <NfseEmissorConfig onSaved={reload} />}

      {!loading && tab === 'emitir' && emitter && <NfseForm emitter={emitter} onEmitted={reload} />}
      {!loading && tab === 'emitir' && !emitter && (
        <Card className="border-[#e6e6e6]">
          <CardHeader>
            <CardTitle>Configure o emissor</CardTitle>
            <CardDescription>
              Antes de emitir, cadastre os dados da empresa prestadora na aba "Emissor".
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {!loading && tab === 'notas' && (
        <div className="space-y-3">
          <div>
            <Button
              variant="outline"
              size="sm"
              className="border-[#024756] text-[#024756] hover:bg-[#024756]/5"
              onClick={() => setImportOpen(true)}
            >
              <Upload className="mr-2 h-4 w-4" /> Importar XML
            </Button>
          </div>
          <NfseEmitidasList />
        </div>
      )}

      <NfseImportXmlDialog open={importOpen} onOpenChange={setImportOpen} onImported={reload} />
    </div>
  )
}
