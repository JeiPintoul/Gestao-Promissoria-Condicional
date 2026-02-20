"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { MoneyInput } from "@/components/ui/money-input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Search, X } from "lucide-react"
import { TipoPagamento, PagamentoUtils, BuscarPagamentosParams } from "@/types/pagamento"

interface PagamentosFiltrosProps {
  onFilter: (filtros: BuscarPagamentosParams) => void
}

export function PagamentosFiltros({ onFilter }: Readonly<PagamentosFiltrosProps>) {
  const [filtros, setFiltros] = useState({
    nomeCliente: "",
    dataPagamentoDe: "",
    dataPagamentoAte: "",
    valorMinimo: "",
    valorMaximo: "",
    tipo: "TODOS" as TipoPagamento | "TODOS",
  })

  const handleChange = (field: string, value: string) => {
    setFiltros((prev) => ({
      ...prev,
      [field]: value
    }))
  }

  const limparFiltros = () => {
    setFiltros({
      nomeCliente: "",
      dataPagamentoDe: "",
      dataPagamentoAte: "",
      valorMinimo: "",
      valorMaximo: "",
      tipo: "TODOS",
    })
    onFilter({})
  }

  const aplicarFiltros = () => {
    const params: BuscarPagamentosParams = {
      ...(filtros.nomeCliente && { nomeCliente: filtros.nomeCliente }),
      ...(filtros.dataPagamentoDe && { dataPagamentoDe: filtros.dataPagamentoDe }),
      ...(filtros.dataPagamentoAte && { dataPagamentoAte: filtros.dataPagamentoAte }),
      ...(filtros.valorMinimo && { valorMinimo: Number(filtros.valorMinimo) }),
      ...(filtros.valorMaximo && { valorMaximo: Number(filtros.valorMaximo) }),
      ...(filtros.tipo && filtros.tipo !== "TODOS" && { tipo: filtros.tipo as TipoPagamento }),
    }
    onFilter(params)
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Nome do Cliente</Label>
            <Input
              placeholder="Digite o nome..."
              value={filtros.nomeCliente}
              onChange={(e) => handleChange("nomeCliente", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Tipo de Pagamento</Label>
            <Select 
              value={filtros.tipo} 
              onValueChange={(value) => handleChange("tipo", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos</SelectItem>
                {PagamentoUtils.listarTipos().map((t) => (
                  <SelectItem key={t} value={t}>
                    {PagamentoUtils.tipoToString(t)}
                  </SelectItem>
                ))}
                <SelectItem value="ESTORNO">Estorno</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Data Inicial</Label>
            <Input
              type="datetime-local"
              value={filtros.dataPagamentoDe}
              onChange={(e) => handleChange("dataPagamentoDe", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Data Final</Label>
            <Input
              type="datetime-local"
              value={filtros.dataPagamentoAte}
              onChange={(e) => handleChange("dataPagamentoAte", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Valor Mínimo</Label>
            <MoneyInput
              value={filtros.valorMinimo}
              onChange={(value) => handleChange("valorMinimo", value.toString())}
            />
          </div>

          <div className="space-y-2">
            <Label>Valor Máximo</Label>
            <MoneyInput
              value={filtros.valorMaximo}
              onChange={(value) => handleChange("valorMaximo", value.toString())}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={limparFiltros}>
            <X className="h-4 w-4 mr-2" />
            Limpar
          </Button>
          <Button onClick={aplicarFiltros}>
            <Search className="h-4 w-4 mr-2" />
            Filtrar
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
