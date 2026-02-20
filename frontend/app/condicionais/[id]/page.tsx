import { ProtectedRoute } from "@/components/protected-route"
import { CondicionalDetalhes } from "@/components/condicionais/condicional-detalhes"
import { Suspense } from "react"

interface CondicionalDetalhesPageProps {
  readonly params: Promise<{ readonly id: string }>
}

export default async function CondicionalDetalhesPage({ params }: CondicionalDetalhesPageProps) {
  const resolvedParams = await params
  return (
    <ProtectedRoute>
      <div className="container mx-auto py-6">
        <Suspense fallback={<div>Carregando...</div>}>
          <CondicionalDetalhes condicionalId={resolvedParams.id} />
        </Suspense>
      </div>
    </ProtectedRoute>
  )
}
