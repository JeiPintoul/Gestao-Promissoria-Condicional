"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { apiClient } from "@/lib/api-client"
import type { ClienteResponseDTO } from "@/types/cliente"

export interface ClienteSelectProps {
  onSelect: (cliente: ClienteResponseDTO) => void
  value?: string
  disabled?: boolean
}

export function ClienteSelect({ onSelect, value, disabled }: Readonly<ClienteSelectProps>) {
  const [open, setOpen] = React.useState(false)
  const [clientes, setClientes] = React.useState<ClienteResponseDTO[]>([])
  const [selectedCliente, setSelectedCliente] = React.useState<ClienteResponseDTO | null>(null)
  React.useEffect(() => {
    const carregarClientes = async () => {
      try {
        const response = await apiClient.listarClientes()
        if (response.data?.content) {
          setClientes(response.data.content)
          if (value) {
            const cliente = response.data.content.find((c: ClienteResponseDTO) => c.id === value)
            if (cliente) {
              setSelectedCliente(cliente)
            }
          }
        }
      } catch (error) {
        console.error("Erro ao carregar clientes:", error)
      }
    }

    carregarClientes()
  }, [value])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={disabled}
        >
          {selectedCliente ? selectedCliente.nome : "Selecione um cliente..."}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <Command>
          <CommandInput placeholder="Buscar cliente..." />
          <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
          <CommandGroup>
            <ScrollArea className="h-72">
              {clientes.map((cliente) => (
                <CommandItem
                  key={cliente.id}
                  onSelect={() => {
                    setSelectedCliente(cliente)
                    onSelect(cliente)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selectedCliente?.id === cliente.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <div className="flex flex-col">
                    <span>{cliente.nome}</span>
                    <span className="text-sm text-muted-foreground">
                      {cliente.apelido ? `(${cliente.apelido})` : cliente.cpf}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </ScrollArea>
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
