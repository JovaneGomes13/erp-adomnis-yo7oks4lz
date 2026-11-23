import { useState, useEffect } from 'react'
import { Search, Mail, Phone, Box, MapPin } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FornecedorFormModal } from '@/components/cadastros/FornecedorFormModal'
import { ImportXMLModal } from '@/components/cadastros/ImportXMLModal'
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'
import { withCompanyFilter } from '@/lib/company'

export default function Fornecedores() {
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [editingSupplier, setEditingSupplier] = useState<any | undefined>(undefined)
  const [modalOpen, setModalOpen] = useState(false)

  const loadData = async () => {
    try {
      const data = await pb.collection('suppliers').getFullList({
        sort: 'name',
        filter: withCompanyFilter(),
      })
      setSuppliers(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('suppliers', loadData)

  const filteredSuppliers = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.document.includes(searchTerm),
  )

  const handleEdit = (supplier: any) => {
    setEditingSupplier(supplier)
    setModalOpen(true)
  }

  const handleOpenChange = (open: boolean) => {
    setModalOpen(open)
    if (!open) {
      setTimeout(() => setEditingSupplier(undefined), 300)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">
            Cadastro de Fornecedores
          </h1>
          <p className="text-muted-foreground">
            Gerencie seus fornecedores para contas a pagar e emissão de NFe.
          </p>
        </div>
        <div className="flex gap-2">
          <ImportXMLModal onImported={loadData} />
          <FornecedorFormModal
            open={modalOpen}
            onOpenChange={handleOpenChange}
            supplier={editingSupplier}
            onSaved={loadData}
          />
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-10 h-10 max-w-md bg-white shadow-sm border-[#e6e6e6]"
          placeholder="Buscar por Razão Social, Fantasia ou CNPJ..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSuppliers.map((fornecedor) => (
          <Card key={fornecedor.id} className="hover:shadow-md transition-shadow border-[#e6e6e6]">
            <CardHeader className="pb-2 flex flex-row items-start justify-between space-y-0">
              <div className="flex items-center gap-2 pr-2">
                <div className="p-2 bg-[#024756]/10 rounded-lg">
                  <Box className="h-5 w-5 text-[#024756]" />
                </div>
                <div className="flex flex-col">
                  <CardTitle
                    className="text-base line-clamp-1 leading-tight"
                    title={fornecedor.name}
                  >
                    {fornecedor.name}
                  </CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm pt-4">
              <div className="flex items-center text-muted-foreground">
                <span className="font-mono text-foreground font-medium">{fornecedor.document}</span>
              </div>
              <div className="flex items-center text-muted-foreground">
                <MapPin className="h-4 w-4 mr-2 shrink-0" />
                <span className="truncate">
                  {fornecedor.street
                    ? `${fornecedor.street}, ${fornecedor.number}`
                    : 'Endereço não informado'}
                  {fornecedor.city ? ` - ${fornecedor.city}/${fornecedor.state}` : ''}
                </span>
              </div>
              <div className="flex items-center text-muted-foreground">
                <Mail className="h-4 w-4 mr-2 shrink-0" />
                <span className="truncate">{fornecedor.email || 'Não informado'}</span>
              </div>
              <div className="flex items-center text-muted-foreground">
                <Phone className="h-4 w-4 mr-2 shrink-0" />
                <span>{fornecedor.phone || 'Não informado'}</span>
              </div>

              <div className="pt-4 border-t border-[#e6e6e6] mt-4 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-[#e6e6e6]"
                  onClick={() => handleEdit(fornecedor)}
                >
                  Editar Fornecedor
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredSuppliers.length === 0 && (
          <div className="col-span-full py-12 text-center text-muted-foreground">
            Nenhum fornecedor encontrado. Adicione um novo ou importe via XML.
          </div>
        )}
      </div>
    </div>
  )
}
