"use client"

import type React from "react"
import { Button } from "@/components/ui/button"
import { Printer } from "lucide-react"
import { useState } from "react"

interface PrintButtonProps {
  title: string
  content: React.ReactNode | string
  variant?: "default" | "outline" | "ghost"
  size?: "default" | "sm" | "lg"
  templateType?: "promissoria" | "condicional" | "pagamento" | "relatorio"
  data?: any
}

export function PrintButton({
  title,
  content,
  variant = "outline",
  size = "default",
  templateType = "relatorio",
  data,
}: PrintButtonProps) {
  const [isPrinting, setIsPrinting] = useState(false)

  const getTemplateHTML = (type: string, data: any) => {
    switch (type) {
      case "promissoria":
        return `
          <div class="promissoria-template">
            <div class="header">
              <h1>PROMISSÓRIA</h1>
              <p>Nº ${data?.numero || "N/A"}</p>
            </div>
            <div class="content">
              <p><strong>Valor:</strong> R$ ${data?.valor?.toFixed(2) || "0,00"}</p>
              <p><strong>Cliente:</strong> ${data?.clienteNome || "N/A"}</p>
              <p><strong>Vencimento:</strong> ${data?.dataVencimento || "N/A"}</p>
              <p><strong>Status:</strong> ${data?.status || "N/A"}</p>
              ${
                data?.parcelas
                  ? `
                <h3>Parcelas:</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Parcela</th>
                      <th>Valor</th>
                      <th>Vencimento</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${data.parcelas
                      .map(
                        (parcela: any) => `
                      <tr>
                        <td>${parcela.numero}</td>
                        <td>R$ ${parcela.valor.toFixed(2)}</td>
                        <td>${parcela.dataVencimento}</td>
                        <td>${parcela.status}</td>
                      </tr>
                    `,
                      )
                      .join("")}
                  </tbody>
                </table>
              `
                  : ""
              }
              ${data?.observacoes ? `<p><strong>Observações:</strong> ${data.observacoes}</p>` : ""}
            </div>
            <div class="footer">
              <div class="assinatura">
                <p>_________________________________</p>
                <p>Assinatura do Devedor</p>
              </div>
            </div>
          </div>
        `

      case "condicional":
        return `
          <div class="condicional-template">
            <div class="header">
              <h1>CONDICIONAL</h1>
              <p>Nº ${data?.numero || "N/A"}</p>
            </div>
            <div class="content">
              <p><strong>Cliente:</strong> ${data?.clienteNome || "N/A"}</p>
              <p><strong>Data Limite:</strong> ${data?.dataLimite || "N/A"}</p>
              <p><strong>Status:</strong> ${data?.status || "N/A"}</p>
              ${
                data?.itens
                  ? `
                <h3>Itens:</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Descrição</th>
                      <th>Quantidade</th>
                      <th>Valor Unitário</th>
                      <th>Valor Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${data.itens
                      .map(
                        (item: any) => `
                      <tr>
                        <td>${item.descricao}</td>
                        <td>${item.quantidade}</td>
                        <td>R$ ${item.valorUnitario.toFixed(2)}</td>
                        <td>R$ ${item.valorTotal.toFixed(2)}</td>
                        <td>${item.status}</td>
                      </tr>
                    `,
                      )
                      .join("")}
                  </tbody>
                </table>
                <p><strong>Valor Total:</strong> R$ ${data.itens.reduce((total: number, item: any) => total + item.valorTotal, 0).toFixed(2)}</p>
              `
                  : ""
              }
              ${data?.observacoes ? `<p><strong>Observações:</strong> ${data.observacoes}</p>` : ""}
            </div>
            <div class="footer">
              <div class="assinatura">
                <p>_________________________________</p>
                <p>Assinatura do Cliente</p>
              </div>
            </div>
          </div>
        `

      case "pagamento":
        return `
          <div class="pagamento-template">
            <div class="header">
              <h1>RECIBO DE PAGAMENTO</h1>
              <p>Nº ${data?.id || "N/A"}</p>
            </div>
            <div class="content">
              <p><strong>Cliente:</strong> ${data?.clienteNome || "N/A"}</p>
              <p><strong>Valor Pago:</strong> R$ ${data?.valor?.toFixed(2) || "0,00"}</p>
              <p><strong>Data do Pagamento:</strong> ${data?.dataPagamento || "N/A"}</p>
              <p><strong>Forma de Pagamento:</strong> ${data?.formaPagamento || "N/A"}</p>
              ${data?.promissoria ? `<p><strong>Promissória:</strong> ${data.promissoria}</p>` : ""}
              ${data?.parcela ? `<p><strong>Parcela:</strong> ${data.parcela}</p>` : ""}
              ${data?.observacoes ? `<p><strong>Observações:</strong> ${data.observacoes}</p>` : ""}
            </div>
            <div class="footer">
              <div class="assinatura">
                <p>_________________________________</p>
                <p>Assinatura do Recebedor</p>
              </div>
            </div>
          </div>
        `

      default:
        return typeof content === "string" ? content : ""
    }
  }

  const handlePrint = () => {
    setIsPrinting(true)

    const printWindow = window.open("", "_blank")

    if (printWindow) {
      const templateHTML = data ? getTemplateHTML(templateType, data) : typeof content === "string" ? content : ""

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${title}</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                margin: 20px;
                line-height: 1.6;
                color: #333;
              }
              .header {
                text-align: center;
                border-bottom: 2px solid #333;
                padding-bottom: 20px;
                margin-bottom: 30px;
              }
              .header h1 {
                margin: 0;
                font-size: 24px;
                font-weight: bold;
              }
              .content {
                margin-bottom: 50px;
              }
              .footer {
                border-top: 1px solid #ccc;
                padding-top: 20px;
                text-align: center;
                font-size: 12px;
                color: #666;
              }
              .assinatura {
                margin-top: 50px;
                text-align: center;
              }
              .assinatura p {
                margin: 5px 0;
              }
              table {
                width: 100%;
                border-collapse: collapse;
                margin: 20px 0;
              }
              th, td {
                border: 1px solid #ddd;
                padding: 8px;
                text-align: left;
              }
              th {
                background-color: #f5f5f5;
                font-weight: bold;
              }
              .promissoria-template, .condicional-template, .pagamento-template {
                max-width: 800px;
                margin: 0 auto;
              }
              @media print {
                body { 
                  margin: 0; 
                  font-size: 12px;
                }
                .no-print { 
                  display: none; 
                }
                .header {
                  page-break-inside: avoid;
                }
                table {
                  page-break-inside: avoid;
                }
              }
            </style>
          </head>
          <body>
            ${templateHTML}
            <div class="footer">
              <p>Sistema de Gestão - Documento gerado em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}</p>
            </div>
          </body>
        </html>
      `)

      printWindow.document.close()

      printWindow.onload = () => {
        printWindow.print()
        printWindow.close()
        setIsPrinting(false)
      }
    } else {
      setIsPrinting(false)
    }
  }

  return (
    <Button variant={variant} size={size} onClick={handlePrint} disabled={isPrinting}>
      <Printer className="h-4 w-4 mr-2" />
      {isPrinting ? "Imprimindo..." : "Imprimir"}
    </Button>
  )
}
