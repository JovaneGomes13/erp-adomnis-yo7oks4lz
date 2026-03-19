import { useState } from 'react'
import { Search, Building2, MapPin, Mail, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import useContactStore, { Customer } from '@/stores/useContactStore'
import { ClienteFormModal } from '@/components/cadastros/ClienteFormModal'

export default function Clientes() {
  const { customers } = useContactStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [editingCustomer, setEditingCustomer] = useState<Customer | undefined>(undefined)
  const [modalOpen, setModalOpen] = useState(false)

  const filteredCustomers = customers.filter(
    (c) =>
      c.nome.toLowerCase().includes(searchTerm.toLowerCase()) || c.documento.includes(searchTerm),
  )

  const handleEdit = (customer: Customer) => {
    setEditingCustomer(customer)
    setModalOpen(true)
  }

  const handleOpenChange = (open: boolean) => {
    setModalOpen(open)
    if (!open) {
      setTimeout(() => setEditingCustomer(undefined), 300)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Cadastro de Clientes</h1>
          <p className="text-muted-foreground">
            Gerencie sua base de clientes para faturamento e vendas.
          </p>
        </div>
        <ClienteFormModal
          open={modalOpen}
          onOpenChange={handleOpenChange}
          customer={editingCustomer}
        />
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-10 h-10 max-w-md bg-white shadow-sm border-[#e6e6e6]"
          placeholder="Buscar cliente por Razão Social ou CNPJ/CPF..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCustomers.map((cliente) => (
          <Card key={cliente.id} className="hover:shadow-md transition-shadow border-[#e6e6e6]">
            <CardHeader className="pb-2 flex flex-row items-start justify-between space-y-0">
              <div className="flex items-center gap-2 pr-2">
                <div className="p-2 bg-accent/10 rounded-lg">
                  <Building2 className="h-5 w-5 text-accent" />
                </div>
                <CardTitle className="text-base line-clamp-1 leading-tight">
                  {cliente.nome}
                </CardTitle>
              </div>
              <Badge
                variant={cliente.status === 'Ativo' ? 'default' : 'secondary'}
                className={
                  cliente.status === 'Ativo'
                    ? 'bg-emerald-500 hover:bg-emerald-600 font-normal shrink-0'
                    : 'font-normal shrink-0'
                }
              >
                {cliente.status}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm pt-4">
              <div className="flex items-center text-muted-foreground">
                <span className="font-mono text-foreground font-medium">{cliente.documento}</span>
              </div>
              <div className="flex items-center text-muted-foreground">
                <Mail className="h-4 w-4 mr-2 shrink-0" />
                <span className="truncate">{cliente.email || 'Não informado'}</span>
              </div>
              <div className="flex items-center text-muted-foreground">
                <Phone className="h-4 w-4 mr-2 shrink-0" />
                <span>{cliente.telefone || 'Não informado'}</span>
              </div>
              <div className="flex items-center text-muted-foreground">
                <MapPin className="h-4 w-4 mr-2 shrink-0" />
                <span className="truncate">{cliente.cidade || 'Não informado'}</span>
              </div>
              <div className="pt-4 border-t border-[#e6e6e6] mt-4 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-[#e6e6e6]"
                  onClick={() => handleEdit(cliente)}
                >
                  Editar Dados
                </Button>
                <Button variant="secondary" size="sm" className="w-full">
                  Emitir Nota
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredCustomers.length === 0 && (
          <div className="col-span-full py-12 text-center text-muted-foreground">
            Nenhum cliente encontrado com a busca atual.
          </div>
        )}
      </div>
    </div>
  )
}
