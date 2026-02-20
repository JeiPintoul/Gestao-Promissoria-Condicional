"use client"

import { useRouter } from "next/navigation"
import { apiClient } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import { FileText, Undo2 } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { PagamentoResponseDTO, PagamentoUtils } from "@/types/pagamento"
import { ClienteResponseDTO } from "@/types/cliente"

interface ListaPagamentosProps {
  readonly pagamentos: Array<
    PagamentoResponseDTO & {
      clienteId: string
      nomeCliente: string
      promissoriaId: string
    }
  >
  readonly cliente?: ClienteResponseDTO
}

export function ListaPagamentos({ pagamentos, cliente }: ListaPagamentosProps) {
  const router = useRouter()

  const handleEstornar = async (pagamentoId: string) => {
    if (window.confirm("Tem certeza que deseja estornar este pagamento?")) {
      try {
        const response = await apiClient.estornarPagamento(pagamentoId, {
          usuarioId: "atual" // O backend vai pegar o usuário do token
        })
        if (response.success) {
          window.location.reload()
        } else {
          alert(response.error || "Erro ao estornar pagamento")
        }
      } catch (error) {
        console.error("Erro ao estornar:", error)
        alert("Erro ao estornar pagamento")
      }
    }
  }



  return (
    <div className="space-y-4">


      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Usuário</TableHead>
              <TableHead>Observações</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagamentos.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-24 text-center text-muted-foreground"
                >
                  Nenhum pagamento encontrado
                </TableCell>
              </TableRow>
            ) : (
              pagamentos.map((pagamento) => (
                <TableRow key={pagamento.id}>
                  <TableCell>
                    {PagamentoUtils.formatarDataHora(pagamento.dataPagamento)}
                  </TableCell>
                  <TableCell className={pagamento.tipo === "ESTORNO" ? "text-red-600" : "text-green-600"}>
                    {pagamento.tipo === "ESTORNO" ? " " : "+ "}
                    {PagamentoUtils.formatarValor(pagamento.valor)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={pagamento.tipo === "ESTORNO" ? "destructive" : "outline"}>
                      {PagamentoUtils.tipoToString(pagamento.tipo)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="link" size="sm" className="px-0" onClick={() => router.push(`/clientes/${pagamento.clienteId}`)}>
                      {pagamento.nomeCliente}
                    </Button>
                  </TableCell>
                  <TableCell>{pagamento.nomeUsuario || "N/A"}</TableCell>
                  <TableCell>{pagamento.tipo === "ESTORNO" ? "Estorno de pagamento" : pagamento.observacoes || "-"}</TableCell>
                  <TableCell align="right">
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => router.push(`/promissorias/${pagamento.promissoriaId}`)}>
                        <FileText className="h-4 w-4 mr-2" />
                        Ver Parcela
                      </Button>
                      {pagamento.tipo !== "ESTORNO" && (
                        <Button variant="destructive" size="sm" onClick={() => handleEstornar(pagamento.id)}>
                          <Undo2 className="h-4 w-4 mr-2" />
                          Estornar
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
