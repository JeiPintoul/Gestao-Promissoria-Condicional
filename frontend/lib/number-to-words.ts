/**
 * Utilitário para conversão de números para texto por extenso em português brasileiro.
 * 
 * @module number-to-words
 * @description Converte valores monetários para sua representação por extenso,
 * seguindo as regras gramaticais do português brasileiro.
 */

// Unidades de 0 a 19
const UNITS = [
  "", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove",
  "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"
];

// Dezenas
const TENS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];

// Centenas (quando não há resto - apenas para 200, 300, etc.)
const HUNDREDS_EXACT = [
  "", "cem", "duzentos", "trezentos", "quatrocentos", 
  "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"
];

// Centenas (quando há resto - "cento" para 100+resto)
const HUNDREDS_WITH_REST = [
  "", "cento", "duzentos", "trezentos", "quatrocentos", 
  "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"
];

/**
 * Converte números de 0 a 999 para extenso.
 * 
 * Regras:
 * - 100 = "cem"
 * - 101-199 = "cento e X"
 * - 200-299 = "duzentos" ou "duzentos e X"
 * 
 * @param num - Número de 0 a 999
 * @returns Representação por extenso
 */
function belowThousand(num: number): string {
  if (num === 0) return "";
  if (num < 20) return UNITS[num];
  if (num < 100) {
    const t = Math.floor(num / 10);
    const u = num % 10;
    return u === 0 ? TENS[t] : `${TENS[t]} e ${UNITS[u]}`;
  }
  // Centenas
  const h = Math.floor(num / 100);
  const rest = num % 100;
  if (rest === 0) {
    // 100 exato = "cem", 200 = "duzentos", etc.
    return HUNDREDS_EXACT[h];
  }
  // Com resto: "cento e X", "duzentos e X", etc.
  return `${HUNDREDS_WITH_REST[h]} e ${belowThousand(rest)}`;
}

/**
 * Converte um número inteiro para extenso.
 * Suporta até bilhões (999.999.999.999).
 * 
 * Regras aplicadas:
 * - "mil" sem "um" na frente (não "um mil", apenas "mil")
 * - "um milhão" / "dois milhões"
 * - "um bilhão" / "dois bilhões"
 * - Conjunção "e" usada corretamente entre partes
 * 
 * @param num - Número inteiro positivo
 * @returns Representação por extenso
 */
function numberToText(num: number): string {
  if (num === 0) return "zero";
  
  const billions = Math.floor(num / 1000000000);
  const millions = Math.floor((num % 1000000000) / 1000000);
  const thousands = Math.floor((num % 1000000) / 1000);
  const rest = num % 1000;
  
  const parts: string[] = [];
  
  // Bilhões
  if (billions > 0) {
    if (billions === 1) {
      parts.push("um bilhão");
    } else {
      parts.push(`${belowThousand(billions)} bilhões`);
    }
  }
  
  // Milhões
  if (millions > 0) {
    if (millions === 1) {
      parts.push("um milhão");
    } else {
      parts.push(`${belowThousand(millions)} milhões`);
    }
  }
  
  // Milhares (não usa "um" antes de "mil")
  if (thousands > 0) {
    if (thousands === 1) {
      parts.push("mil");
    } else {
      parts.push(`${belowThousand(thousands)} mil`);
    }
  }
  
  // Resto (unidades, dezenas, centenas)
  if (rest > 0) {
    parts.push(belowThousand(rest));
  }
  
  // Juntar as partes com conectivos apropriados
  if (parts.length === 1) {
    return parts[0];
  }
  
  // Regras de conjunção em português:
  // - "e" é usado quando o número seguinte é menor que 100 OU é uma centena exata
  // - Ex: "mil e um", "mil e cem", "mil cento e cinquenta"
  let result = parts[0];
  for (let i = 1; i < parts.length; i++) {
    const current = parts[i];
    // Usa "e" se o valor for menor que 100 ou for centena exata
    const needsE = (i === parts.length - 1 && (rest < 100 || rest % 100 === 0));
    
    if (needsE) {
      result += ` e ${current}`;
    } else {
      result += ` ${current}`;
    }
  }
  
  return result;
}

/**
 * Converte um número para valor por extenso em português brasileiro (reais e centavos).
 * 
 * Regras do português aplicadas:
 * - "cem" para 100 exato, "cento" quando há resto (101-199)
 * - "mil" sem "um" na frente (não "um mil")
 * - Suporta até bilhões
 * - Conjunção "e" usada corretamente entre partes
 * - "de reais" após milhão/bilhão quando é número redondo
 * 
 * @example
 * numberToWordsPt(100)     // "Cem reais"
 * numberToWordsPt(150)     // "Cento e cinquenta reais"
 * numberToWordsPt(1000)    // "Mil reais"
 * numberToWordsPt(1001)    // "Mil e um reais"
 * numberToWordsPt(1100)    // "Mil e cem reais"
 * numberToWordsPt(1150)    // "Mil cento e cinquenta reais"
 * numberToWordsPt(2000)    // "Dois mil reais"
 * numberToWordsPt(1000000) // "Um milhão de reais"
 * numberToWordsPt(1.50)    // "Um real e cinquenta centavos"
 * 
 * @param n - Valor numérico (pode incluir centavos como decimais)
 * @returns Valor por extenso com primeira letra maiúscula
 */
export function numberToWordsPt(n: number): string {
  if (!isFinite(n)) return "";
  
  const absN = Math.abs(n);
  let reaisPart = Math.floor(absN);
  let cents = Math.round((absN - reaisPart) * 100);
  
  // Ajuste de arredondamento (0.995 → 1.00)
  if (cents === 100) {
    reaisPart += 1;
    cents = 0;
  }

  const reaisText = numberToText(reaisPart);
  
  // Concordância: "de reais" após milhão/bilhão quando é número redondo
  const needsDeReais = (reaisPart >= 1000000 && reaisPart % 1000000 === 0) ||
                       (reaisPart >= 1000000000 && reaisPart % 1000000000 === 0);
  const reaisLabel = reaisPart === 1 ? " real" : (needsDeReais ? " de reais" : " reais");
  
  let result = "";
  
  if (reaisPart > 0) {
    result = `${reaisText}${reaisLabel}`;
  }
  
  if (cents > 0) {
    const centsText = belowThousand(cents) || "zero";
    const centsLabel = cents === 1 ? " centavo" : " centavos";
    result = result ? `${result} e ${centsText}${centsLabel}` : `${centsText}${centsLabel}`;
  }
  
  if (!result) {
    result = "Zero reais";
  }
  
  // Remove espaços duplos, trim e capitaliza primeira letra
  return result.replace(/  +/g, " ").trim().replace(/^./, (c) => c.toUpperCase());
}

/**
 * Converte um número para extenso (apenas o número, sem moeda).
 * 
 * @example
 * numberToWordsSimple(123) // "Cento e vinte e três"
 * numberToWordsSimple(1000) // "Mil"
 * 
 * @param n - Número inteiro
 * @returns Número por extenso com primeira letra maiúscula
 */
export function numberToWordsSimple(n: number): string {
  if (!isFinite(n) || !Number.isInteger(n)) return "";
  const text = numberToText(Math.abs(Math.floor(n)));
  return text.replace(/^./, (c) => c.toUpperCase());
}
