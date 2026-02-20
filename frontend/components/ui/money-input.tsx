"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export interface MoneyInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "type"> {
  value: number | string
  onChange: (value: number) => void
  /** Se deve mostrar o prefixo "R$" */
  showPrefix?: boolean
}

/**
 * Componente de input para valores monetários.
 * - Aceita vírgula como separador decimal (padrão brasileiro)
 * - Não exibe "0" inicial que atrapalha a digitação
 * - Converte automaticamente vírgula para ponto
 * - Limita a 2 casas decimais
 */
const MoneyInput = React.forwardRef<HTMLInputElement, MoneyInputProps>(
  ({ className, value, onChange, showPrefix = false, placeholder = "0,00", ...props }, ref) => {
    // Converte o valor numérico para string formatada para exibição
    const formatForDisplay = (val: number | string): string => {
      if (val === "" || val === 0 || val === "0") return ""
      const num = typeof val === "string" ? parseFloat(val) : val
      if (isNaN(num) || num === 0) return ""
      // Formata com vírgula como separador decimal
      return num.toString().replace(".", ",")
    }

    const [displayValue, setDisplayValue] = React.useState(() => formatForDisplay(value))

    // Atualiza o display quando o valor externo muda
    React.useEffect(() => {
      const formatted = formatForDisplay(value)
      // Só atualiza se o valor realmente mudou para evitar cursor jumping
      if (formatted !== displayValue && !displayValue.endsWith(",")) {
        setDisplayValue(formatted)
      }
    }, [value])

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let inputValue = e.target.value

      // Remove caracteres não permitidos (permite apenas números, vírgula e ponto)
      inputValue = inputValue.replace(/[^0-9,.-]/g, "")

      // Converte ponto para vírgula para padronizar
      inputValue = inputValue.replace(".", ",")

      // Permite apenas uma vírgula
      const parts = inputValue.split(",")
      if (parts.length > 2) {
        inputValue = parts[0] + "," + parts.slice(1).join("")
      }

      // Limita a 2 casas decimais
      if (parts.length === 2 && parts[1].length > 2) {
        inputValue = parts[0] + "," + parts[1].slice(0, 2)
      }

      // Atualiza o display
      setDisplayValue(inputValue)

      // Converte para número e envia para o onChange
      const numericValue = parseFloat(inputValue.replace(",", ".")) || 0
      onChange(numericValue)
    }

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      // Ao sair do campo, formata corretamente
      const numericValue = parseFloat(displayValue.replace(",", ".")) || 0
      if (numericValue > 0) {
        // Formata com 2 casas decimais se houver centavos
        const formatted = numericValue.toFixed(2).replace(".", ",")
        // Remove zeros desnecessários (ex: 10,00 -> 10)
        const clean = formatted.replace(/,00$/, "").replace(/(\d+,\d)0$/, "$1")
        setDisplayValue(clean === "0" ? "" : clean)
      } else {
        setDisplayValue("")
      }
      props.onBlur?.(e)
    }

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      // Seleciona todo o conteúdo ao focar para facilitar edição
      e.target.select()
      props.onFocus?.(e)
    }

    return (
      <div className="relative">
        {showPrefix && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
            R$
          </span>
        )}
        <Input
          ref={ref}
          type="text"
          inputMode="decimal"
          className={cn(showPrefix && "pl-9", className)}
          value={displayValue}
          onChange={handleChange}
          onBlur={handleBlur}
          onFocus={handleFocus}
          placeholder={placeholder}
          {...props}
        />
      </div>
    )
  }
)
MoneyInput.displayName = "MoneyInput"

export { MoneyInput }
