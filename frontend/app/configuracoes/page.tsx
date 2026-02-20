"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { Header } from "@/components/header"
import { Sidebar } from "@/components/sidebar"
import { ConfiguracoesForm } from "@/components/configuracoes/configuracoes-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ThemeToggle } from "@/components/theme-toggle"
import { Label } from "@/components/ui/label"
import { Palette } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"

export default function ConfiguracoesPage() {
  const { temPermissaoAdmin } = useAuth()

  return (
    <ProtectedRoute>
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background p-6">
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
                <p className="text-muted-foreground">Gerencie as configurações e preferências do sistema.</p>
              </div>

              <Tabs defaultValue={temPermissaoAdmin() ? "sistema" : "aparencia"} className="space-y-6">
                <TabsList>
                  {/* Renderização condicional da aba "Sistema" */}
                  {temPermissaoAdmin() && <TabsTrigger value="sistema">Sistema</TabsTrigger>}
                  <TabsTrigger value="aparencia">Aparência</TabsTrigger>
                </TabsList>

                {/* Renderização condicional do conteúdo da aba "Sistema" */}
                {temPermissaoAdmin() && (
                  <TabsContent value="sistema">
                    <ConfiguracoesForm />
                  </TabsContent>
                )}

                <TabsContent value="aparencia">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Palette className="h-5 w-5" />
                        Aparência
                      </CardTitle>
                      <CardDescription>
                        Personalize a aparência do sistema. Essas configurações são salvas localmente neste navegador.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <Label className="text-base">Tema</Label>
                          <p className="text-sm text-muted-foreground">
                            Escolha entre um tema claro ou escuro.
                          </p>
                        </div>
                        <ThemeToggle />
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
