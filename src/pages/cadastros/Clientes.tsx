import { Plus, Search, Building2, MapPin, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

const CLIENTES_MOCK = [
  {
    id: 1,
    nome: 'Tech Solutions S/A',
    cnpj: '12.345.678/0001-90',
    email: 'financeiro@techsol.com',
    cidade: 'São Paulo - SP',
    status: 'Ativo',
  },
  {
    id: 2,
    nome: 'Comércio Varejista Ltda',
    cnpj: '98.765.432/0001-10',
    email: 'contato@varejista.com.br',
    cidade: 'Campinas - SP',
    status: 'Ativo',
  },
  {
    id: 3,
    nome: 'Consultoria Alpha',
    cnpj: '45.123.890/0001-55',
    email: 'admin@alpha.com',
    cidade: 'Rio de Janeiro - RJ',
    status: 'Inativo',
  },
]

export default function Clientes() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cadastro de Clientes</h1>
          <p className="text-muted-foreground">Gerencie sua base de clientes para faturamento.</p>
        </div>
        <Button className="bg-accent">
          <Plus className="mr-2 h-4 w-4" /> Novo Cliente
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-10 h-10 max-w-md bg-white shadow-sm"
          placeholder="Buscar cliente por Razão Social ou CNPJ..."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CLIENTES_MOCK.map((cliente) => (
          <Card key={cliente.id} className="hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader className="pb-2 flex flex-row items-start justify-between space-y-0">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-accent/10 rounded-lg">
                  <Building2 className="h-5 w-5 text-accent" />
                </div>
                <CardTitle className="text-base line-clamp-1">{cliente.nome}</CardTitle>
              </div>
              <Badge
                variant={cliente.status === 'Ativo' ? 'default' : 'secondary'}
                className={cliente.status === 'Ativo' ? 'bg-emerald-500 hover:bg-emerald-600' : ''}
              >
                {cliente.status}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm pt-4">
              <div className="flex items-center text-muted-foreground">
                <span className="font-mono text-foreground">{cliente.cnpj}</span>
              </div>
              <div className="flex items-center text-muted-foreground">
                <Mail className="h-4 w-4 mr-2" />
                {cliente.email}
              </div>
              <div className="flex items-center text-muted-foreground">
                <MapPin className="h-4 w-4 mr-2" />
                {cliente.cidade}
              </div>
              <div className="pt-4 border-t mt-4 flex gap-2">
                <Button variant="outline" size="sm" className="w-full">
                  Editar
                </Button>
                <Button variant="secondary" size="sm" className="w-full">
                  Emitir Nota
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
