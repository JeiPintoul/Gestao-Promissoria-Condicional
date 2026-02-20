"use client"

import Link from "next/link"
import { ChevronRight, Home } from "lucide-react"

interface ClienteBreadcrumbProps {
  clienteNome?: string
  acao?: string
}

export function ClienteBreadcrumb({ clienteNome, acao }: ClienteBreadcrumbProps) {
  return (
    <nav className="flex items-center text-sm text-muted-foreground">
      <Link
        href="/"
        className="flex items-center hover:text-primary transition-colors"
      >
        <Home className="h-4 w-4 mr-1" />
        Início
      </Link>
      <ChevronRight className="h-4 w-4 mx-2" />
      <Link
        href="/clientes"
        className="hover:text-primary transition-colors"
      >
        Clientes
      </Link>
      {clienteNome && (
        <>
          <ChevronRight className="h-4 w-4 mx-2" />
          <span className={!acao ? "text-foreground" : undefined}>
            {clienteNome}
          </span>
        </>
      )}
      {acao && (
        <>
          <ChevronRight className="h-4 w-4 mx-2" />
          <span className="text-foreground">{acao}</span>
        </>
      )}
    </nav>
  )
}
