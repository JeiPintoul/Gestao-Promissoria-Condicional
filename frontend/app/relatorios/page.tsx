"use client"

import React from "react"
import { ProtectedRoute } from "../../components/protected-route"
import { Header } from "../../components/header"
import { Sidebar } from "../../components/sidebar"
import RelatoriosForm from "@/components/relatorios/relatorios-form"

export default function RelatoriosPage() {
  return (
    <ProtectedRoute>
      <div className="min-h-screen flex bg-background">
        <Sidebar />
        <div className="flex-1">
          <Header />
          <main className="p-6">
            <div className="max-w-6xl mx-auto">
              <RelatoriosForm />
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}