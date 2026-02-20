/**
 * Componente de Lista de Usuários (Refatorado e Consistente)
 */

"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Search, Plus, MoreHorizontal, Edit, UserX, UserCheck, Loader2} from "lucide-react"
import { type UsuarioResponseDTO, UsuarioUtils } from "@/types/usuario"
import { apiClient } from "@/lib/api-client"
// CORREÇÃO: Importando o componente e suas props corretamente
import { UsuarioForm} from "./usuario-form"

export function UsuariosList() {
  const [usuarios, setUsuarios] = useState<UsuarioResponseDTO[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [filtroAtivo, setFiltroAtivo] = useState<boolean | undefined>(true) // Padrão para buscar ativos
  const [busca, setBusca] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [usuarioEditando, setUsuarioEditando] = useState<UsuarioResponseDTO | undefined>()

  const carregarUsuarios = async (page = 0) => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await apiClient.listarUsuarios(filtroAtivo, page, 10)
      if (response.error) {
        setError(response.error)
      } else if (response.data) {
        setUsuarios(response.data.content)
        setCurrentPage(response.data.number)
        setTotalPages(response.data.totalPages)
        setTotalElements(response.data.totalElements)
      }
    } catch (err) {
      console.error("Falha ao carregar usuários:", err)
      setError("Não foi possível carregar os usuários.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    carregarUsuarios(0)
  }, [filtroAtivo])

  const handleAction = async (action: () => Promise<any>, successMessage: string, errorMessage: string) => {
    try {
      const response = await action()
      if (response.error) {
        setError(response.error)
      } else {
        await carregarUsuarios(currentPage)
      }
    } catch (err) {
      console.error(errorMessage, err)
      setError(errorMessage)
    }
  }

  const handleDesativar = (usuario: UsuarioResponseDTO) => {
    if (confirm(`Deseja realmente desativar o usuário ${usuario.nome}?`)) {
      handleAction(
        () => apiClient.desativarUsuario(usuario.id),
        "Usuário desativado.",
        "Erro ao desativar usuário."
      )
    }
  }

  const handleReativar = (usuario: UsuarioResponseDTO) => {
    handleAction(
      () => apiClient.reativarUsuario(usuario.id),
      "Usuário reativado.",
      "Erro ao reativar usuário."
    )
  }

  const handleEditar = (usuario: UsuarioResponseDTO) => {
    setUsuarioEditando(usuario)
    setShowForm(true)
  }

  const handleNovo = () => {
    setUsuarioEditando(undefined)
    setShowForm(true)
  }

  const handleFormSuccess = async () => {
    setShowForm(false)
    setUsuarioEditando(undefined)
    await carregarUsuarios(currentPage)
  }

  const handleFormCancel = () => {
    setShowForm(false)
    setUsuarioEditando(undefined)
  }

  const usuariosFiltrados = useMemo(() => {
    if (!busca) return usuarios
    // CORREÇÃO: Buscando apenas por nome
    return usuarios.filter((usuario) =>
      usuario.nome.toLowerCase().includes(busca.toLowerCase())
    )
  }, [usuarios, busca])

  if (showForm) {
    return <UsuarioForm usuario={usuarioEditando} onSuccess={handleFormSuccess} onCancel={handleFormCancel} />
  }

  const renderContent = () => {
    if (isLoading) {
      return (
        <TableRow>
          {/* CORREÇÃO: colSpan ajustado para 4 colunas */}
          <TableCell colSpan={4} className="h-24 text-center">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
          </TableCell>
        </TableRow>
      )
    }
    if (usuariosFiltrados.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={4} className="h-24 text-center">
            Nenhum usuário encontrado.
          </TableCell>
        </TableRow>
      )
    }
    return usuariosFiltrados.map((usuario) => (
      <TableRow key={usuario.id}>
        <TableCell className="font-medium">{usuario.nome}</TableCell>
        <TableCell>
          <Badge variant="secondary">{UsuarioUtils.cargoToString(usuario.cargo)}</Badge>
        </TableCell>
        <TableCell>
          <Badge variant={usuario.ativo ? "default" : "outline"}>{usuario.ativo ? "Ativo" : "Inativo"}</Badge>
        </TableCell>
        <TableCell className="text-right">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleEditar(usuario)}>
                <Edit className="mr-2 h-4 w-4" /> Editar
              </DropdownMenuItem>
              {usuario.ativo ? (
                <DropdownMenuItem onClick={() => handleDesativar(usuario)} className="text-red-600">
                  <UserX className="mr-2 h-4 w-4" /> Desativar
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => handleReativar(usuario)}>
                  <UserCheck className="mr-2 h-4 w-4" /> Reativar
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      </TableRow>
    ))
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Usuários</CardTitle>
            <CardDescription>
              Gerencie os usuários do sistema. Total: {totalElements}
            </CardDescription>
          </div>
          <Button onClick={handleNovo}>
            <Plus className="mr-2 h-4 w-4" /> Novo Usuário
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="pl-8"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="filtro-ativo"
              checked={filtroAtivo === true}
              onCheckedChange={(checked) => setFiltroAtivo(checked ? true : undefined)}
            />
            <Label htmlFor="filtro-ativo">Apenas ativos</Label>
          </div>
        </div>
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                {/* CORREÇÃO: Removidas colunas de Email e Criado em */}
                <TableHead>Nome</TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>{renderContent()}</TableBody>
          </Table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Página {currentPage + 1} de {totalPages}
            </p>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={() => carregarUsuarios(currentPage - 1)} disabled={currentPage === 0}>
                Anterior
              </Button>
              <Button variant="outline" size="sm" onClick={() => carregarUsuarios(currentPage + 1)} disabled={currentPage >= totalPages - 1}>
                Próxima
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
