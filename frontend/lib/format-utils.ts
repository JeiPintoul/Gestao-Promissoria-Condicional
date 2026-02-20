/**
 * Funções utilitárias para formatação de campos
 */

/**
 * Formata um número de CPF
 * Input: 12345678900
 * Output: 123.456.789-00
 */
export function formatarCPF(cpf: string): string {
  // Remove tudo que não for número
  const apenasNumeros = cpf.replace(/\D/g, "")
  
  // Se já tiver 11 dígitos, formata completo
  if (apenasNumeros.length >= 11) {
    return apenasNumeros.slice(0, 11)
      .replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4")
  }
  
  // Formata progressivamente conforme digita
  if (apenasNumeros.length > 9) {
    return apenasNumeros
      .replace(/^(\d{3})(\d{3})(\d{3})(\d{0,2})$/, "$1.$2.$3-$4")
  }
  if (apenasNumeros.length > 6) {
    return apenasNumeros.replace(/^(\d{3})(\d{3})(\d{0,3})$/, "$1.$2.$3")
  }
  if (apenasNumeros.length > 3) {
    return apenasNumeros.replace(/^(\d{3})(\d{0,3})$/, "$1.$2")
  }
  return apenasNumeros
}

/**
 * Formata um número de telefone
 * Suporta tanto celular quanto fixo
 * Input: 64969698080
 * Output: (64) 96969-8080
 */
export function formatarTelefone(telefone: string): string {
  // Remove tudo que não for número
  const apenasNumeros = telefone.replace(/\D/g, "")
  
  if (apenasNumeros.length > 11) {
    return apenasNumeros.slice(0, 11)
      .replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3")
  }
  
  // Se for celular (11 dígitos)
  if (apenasNumeros.length === 11) {
    return apenasNumeros.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3")
  }
  
  // Se for fixo (10 dígitos)
  if (apenasNumeros.length === 10) {
    return apenasNumeros.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3")
  }
  
  // Vai formatando conforme digita
  if (apenasNumeros.length > 2) {
    return `(${apenasNumeros.slice(0, 2)}) ${apenasNumeros.slice(2)}`
  }
  
  return apenasNumeros
}

/**
 * Remove a formatação de um campo
 * Útil antes de enviar para a API
 */
export function removerFormatacao(valor: string): string {
  return valor.replace(/\D/g, "")
}

/**
 * Valida um CPF
 */
export function validarCPF(cpf: string): boolean {
  // Se estiver vazio ou for undefined/null, retorna falso
  if (!cpf) return false
  
  // Remove todos os caracteres não numéricos
  const numeros = cpf.replace(/\D/g, "")
  
  // Verifica se tem exatamente 11 dígitos
  if (numeros.length !== 11) return false
  
  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1{10}$/.test(numeros)) return false
  
  // Converte para array de números usando split
  const digitos = numeros.split("").map(d => parseInt(d))
  
  // Calcula primeiro dígito verificador
  let soma = 0
  for (let i = 0; i < 9; i++) {
    soma += digitos[i] * (10 - i)
  }
  const resto1 = soma % 11
  const digito1 = resto1 < 2 ? 0 : 11 - resto1
  
  if (digitos[9] !== digito1) return false
  
  // Calcula segundo dígito verificador
  soma = 0
  for (let i = 0; i < 10; i++) {
    soma += digitos[i] * (11 - i)
  }
  const resto2 = soma % 11
  const digito2 = resto2 < 2 ? 0 : 11 - resto2
  
  return digitos[10] === digito2
}

/**
 * Valida um telefone
 */
export function validarTelefone(telefone: string): boolean {
  const numeros = telefone.replace(/\D/g, "")
  return numeros.length >= 10 && numeros.length <= 11
}

/**
 * Formata uma data no padrão brasileiro (dd/mm/yyyy)
 * IMPORTANTE: Usa parsing manual para evitar problemas de timezone.
 * Datas ISO (yyyy-mm-dd) são interpretadas como UTC pelo construtor Date,
 * causando diferença de 1 dia quando convertidas para horário local.
 * 
 * @param dateString - String de data no formato ISO (yyyy-mm-dd) ou ISO com timestamp
 * @returns Data formatada no padrão brasileiro (dd/mm/yyyy)
 */
export function formatarData(dateString: string | null | undefined): string {
  if (!dateString) return "-"
  
  // Extrai apenas a parte da data (yyyy-mm-dd)
  const datePart = dateString.split("T")[0]
  const [year, month, day] = datePart.split("-")
  
  if (!year || !month || !day) return "-"
  
  return `${day.padStart(2, "0")}/${month.padStart(2, "0")}/${year}`
}

/**
 * Formata uma data com horário no padrão brasileiro
 * @param dateString - String de data ISO
 * @returns Data e hora formatadas
 */
export function formatarDataHora(dateString: string | null | undefined): string {
  if (!dateString) return "-"
  
  // Se não tiver parte de hora, retorna só a data
  if (!dateString.includes("T")) {
    return formatarData(dateString)
  }
  
  const [datePart, timePart] = dateString.split("T")
  const [year, month, day] = datePart.split("-")
  
  // Extrai hora e minuto do timestamp
  const timeOnly = timePart.split(".")[0] // Remove milissegundos
  const [hour, minute] = timeOnly.split(":")
  
  if (!year || !month || !day) return "-"
  
  return `${day.padStart(2, "0")}/${month.padStart(2, "0")}/${year} ${hour}:${minute}`
}

/**
 * Converte uma data string ISO para Date local (sem problemas de timezone)
 * @param dateString - String de data no formato ISO (yyyy-mm-dd)
 * @returns Objeto Date representando a data local
 */
export function parseDataLocal(dateString: string): Date {
  if (!dateString) return new Date()
  const datePart = dateString.split("T")[0]
  const [year, month, day] = datePart.split("-").map(Number)
  // Mês em JavaScript é 0-indexado
  return new Date(year, month - 1, day)
}

/**
 * Retorna a data atual no formato ISO (yyyy-mm-dd) para uso em inputs type="date"
 */
export function getDataHojeISO(): string {
  const hoje = new Date()
  const year = hoje.getFullYear()
  const month = String(hoje.getMonth() + 1).padStart(2, "0")
  const day = String(hoje.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}
