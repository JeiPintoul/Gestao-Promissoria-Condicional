import { ProtectedRoute } from "@/components/protected-route"
import { PromissoriaDetalhes } from "@/components/promissorias/promissoria-detalhes"
import { Suspense } from "react"

interface PromissoriaDetalhesPageProps {
  readonly params: Promise<{
    readonly id: string
  }>
}

export default async function PromissoriaDetalhesPage({ params }: PromissoriaDetalhesPageProps) {
  // Aguardar os parâmetros e então decodificar o ID
  const resolvedParams = await params
  const decodedId = decodeURIComponent(resolvedParams.id)

  return (
    <ProtectedRoute>
      <div className="container mx-auto py-6">
        <Suspense fallback={<div>Carregando...</div>}>
          <PromissoriaDetalhes promissoriaId={decodedId} />
        </Suspense>
      </div>
    </ProtectedRoute>
  )
}
