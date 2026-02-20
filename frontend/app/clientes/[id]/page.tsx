import { ProtectedRoute } from "@/components/protected-route"
import { ClienteDetalhes } from "@/components/clientes/cliente-detalhes"
import { Suspense } from "react"

interface ClienteDetalhesPageProps {
  readonly params: Promise<{ readonly id: string }>
}

export default async function ClienteDetalhesPage({ params }: ClienteDetalhesPageProps) {
  const resolvedParams = await params
  return (
    <ProtectedRoute>
      <div className="container mx-auto py-6">
        <Suspense fallback={<div>Carregando...</div>}>
          <ClienteDetalhes clienteId={resolvedParams.id} />
        </Suspense>
      </div>
    </ProtectedRoute>
  )
}
