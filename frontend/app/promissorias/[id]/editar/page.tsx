import { ProtectedRoute } from "@/components/protected-route"
import { PromissoriaEditForm } from "@/components/promissorias/promissoria-edit-form"
import { Suspense } from "react"

interface EditPromissoriaPageProps {
  readonly params: Promise<{ readonly id: string }>
}

export default async function EditPromissoriaPage({ params }: EditPromissoriaPageProps) {
  const resolved = await params
  const decodedId = decodeURIComponent(resolved.id)

  return (
    <ProtectedRoute>
      <div className="container mx-auto py-6">
        <Suspense fallback={<div>Carregando...</div>}>
          {/* @ts-expect-error Async Server Component boundary
              PromissoriaEditForm is client-only */}
          <PromissoriaEditForm promissoriaId={decodedId} />
        </Suspense>
      </div>
    </ProtectedRoute>
  )
}
