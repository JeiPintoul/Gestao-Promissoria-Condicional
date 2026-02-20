"use client"

import React, { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/api-client"
import { numberToWordsPt } from "@/lib/number-to-words"

type Item = {
  qtd: string;
  descricao: string;
  precoUnit: string;
  total: string;
};

type FormState = {
  diaEmissaoPromissoria: string;
  mesEmissaoPromissoria: string;
  anoEmissaoPromissoria: string;
  telefoneCliente: string;
  diaVencimentoPromissoria: string;
  mesVencimentoPromissoria: string;
  anoVencimentoPromissoria: string;
  numeroPromissoria: string;
  valorPromissoria: string;
  valorExtensoPromissoria: string;
  totalCondicional: string;
  paymentMethod: string;
  parcelasCount: string;
  atendenteName: string;
  emitenteCliente: string;
  cpfCnpjCliente: string;
  telefoneCliente2: string;
  enderecoCliente: string;
  v1_dia: string;
  v1_mes: string;
  v1_ano: string;
  v1_valor: string;
  v2_dia: string;
  v2_mes: string;
  v2_ano: string;
  v2_valor: string;
  v3_dia: string;
  v3_mes: string;
  v3_ano: string;
  v3_valor: string;
  items: Item[];
  avalistaName: string;
  avalistaCpfCnpj: string;
  avalistaTelefone: string;
  avalistaEndereco: string;
};

const makeInitial = (): FormState => {
  const today = new Date();
  const day = String(today.getDate());
  const month = String(today.getMonth() + 1);
  const year = String(today.getFullYear());

  return {
    diaEmissaoPromissoria: day,
    mesEmissaoPromissoria: month,
    anoEmissaoPromissoria: year,
    telefoneCliente: "",
    diaVencimentoPromissoria: "",
    mesVencimentoPromissoria: "",
    anoVencimentoPromissoria: "",
    numeroPromissoria: "1",
    valorPromissoria: "",
    valorExtensoPromissoria: "",
    totalCondicional: "0.00",
    paymentMethod: "",
    parcelasCount: "",
    atendenteName: "",
    emitenteCliente: "",
    cpfCnpjCliente: "",
    telefoneCliente2: "",
    enderecoCliente: "",
    v1_dia: "",
    v1_mes: "",
    v1_ano: "",
    v1_valor: "",
    v2_dia: "",
    v2_mes: "",
    v2_ano: "",
    v2_valor: "",
    v3_dia: "",
    v3_mes: "",
    v3_ano: "",
    v3_valor: "",
    items: [{ qtd: "", descricao: "", precoUnit: "", total: "" }],
    avalistaName: "",
    avalistaCpfCnpj: "",
    avalistaTelefone: "",
    avalistaEndereco: "",
  };
};

export function RelatoriosForm() {
  const [form, setForm] = useState<FormState>(makeInitial());

  // helper moved out of effect to avoid function declaration inside block
  const formatPhoneRaw = (v?: string) => {
    if (!v) return ''
    const digits = String(v).replace(/\D/g, '')
    if (digits.length === 11) {
      return `(${digits.slice(0,2)}) ${digits.slice(2,7)}-${digits.slice(7)}`
    }
    if (digits.length === 10) {
      return `(${digits.slice(0,2)}) ${digits.slice(2,6)}-${digits.slice(6)}`
    }
    return String(v).trim()
  }

  // On mount, check for a sessionStorage prefill payload and apply it
  React.useEffect(() => {
    try {
      const raw = sessionStorage.getItem('report_prefill')
      if (raw) {
        const obj = JSON.parse(raw)

        // use outer formatPhoneRaw helper

        const transformed: any = { ...obj }
        // normalize phone fields if present
        if (obj.telefoneCliente) transformed.telefoneCliente = formatPhoneRaw(String(obj.telefoneCliente))
        if (obj.telefoneCliente2) transformed.telefoneCliente2 = formatPhoneRaw(String(obj.telefoneCliente2))
        if (obj.avalistaTelefone) transformed.avalistaTelefone = formatPhoneRaw(String(obj.avalistaTelefone))

        // If a numeric valorPromissoria is present, compute its extenso (prefer numeric over extenso text)
        const rawValor = obj.valorPromissoria || obj.totalCondicional || ''
        const cleaned = sanitizeDecimal(String(rawValor))
        if (cleaned) {
          const asNum = Number(cleaned)
          if (isFinite(asNum) && asNum > 0) {
            transformed.valorPromissoria = cleaned
            transformed.valorExtensoPromissoria = numberToWordsPt(asNum)
          }
        }

        // Map vencimento (v1) fields into the promissoria vencimento inputs if present
        if (obj.v1_dia) transformed.diaVencimentoPromissoria = String(obj.v1_dia)
        if (obj.v1_mes) transformed.mesVencimentoPromissoria = String(obj.v1_mes)
        if (obj.v1_ano) transformed.anoVencimentoPromissoria = String(obj.v1_ano)
        // Also accept variants in payload (diaVencimentoPromissoria etc.)
        if (obj.diaVencimentoPromissoria && !transformed.diaVencimentoPromissoria) transformed.diaVencimentoPromissoria = String(obj.diaVencimentoPromissoria)
        if (obj.mesVencimentoPromissoria && !transformed.mesVencimentoPromissoria) transformed.mesVencimentoPromissoria = String(obj.mesVencimentoPromissoria)
        if (obj.anoVencimentoPromissoria && !transformed.anoVencimentoPromissoria) transformed.anoVencimentoPromissoria = String(obj.anoVencimentoPromissoria)

        // ensure items are properly shaped (strings)
        if (Array.isArray(obj.items)) {
          transformed.items = obj.items.map((it: any) => ({
            qtd: String(it.qtd ?? it.quantidade ?? ''),
            descricao: String(it.descricao ?? it.descricaoProduto ?? ''),
            precoUnit: String(it.precoUnit ?? it.valorUnitario ?? ''),
            total: String(it.total ?? ((it.precoUnit && it.qtd) ? (Number(it.precoUnit) * Number(it.qtd)).toString() : '')),
          }))
        }

        // merge into existing form, prefer provided values
        setForm((s) => ({ ...s, ...transformed }))
        sessionStorage.removeItem('report_prefill')
      }
    } catch (err) {
      console.warn('Failed to apply report prefill', err)
    }
  }, [])

  // Função numberToWordsPt importada de @/lib/number-to-words

  function sanitizeDecimal(value: string) {
    if (!value) return "";
    let cleaned = value.replace(/[^0-9.,-]/g, "");
    cleaned = cleaned.replace(/,/g, ".");
    if (cleaned === ".") return "0.";
    if (cleaned.startsWith(".")) {
      const rest = cleaned.slice(1).replace(/\./g, "").slice(0, 2);
      return `0.${rest}`;
    }
    const firstDot = cleaned.indexOf(".");
    if (firstDot >= 0) {
      const intPart = cleaned.slice(0, firstDot) || "0";
      const after = cleaned.slice(firstDot + 1).replace(/\./g, "");
      if (cleaned.endsWith(".")) {
        return `${intPart}.`;
      }
      const frac = after.slice(0, 2);
      return frac ? `${intPart}.${frac}` : intPart;
    }
    return cleaned;
  }

  function sanitizeDay(value: string) {
    const d = sanitizeInteger(value);
    if (!d) return "";
    let n = parseInt(d, 10);
    if (isNaN(n) || n < 1) n = 1;
    if (n > 31) n = 31;
    return String(n);
  }

  function sanitizeMonth(value: string) {
    const m = sanitizeInteger(value);
    if (!m) return "";
    let n = parseInt(m, 10);
    if (isNaN(n) || n < 1) n = 1;
    if (n > 12) n = 12;
    return String(n);
  }

  function formatDecimalFixed(value: string) {
    const cleaned = sanitizeDecimal(value);
    const num = parseFloat(cleaned || "0");
    if (isNaN(num)) return "0.00";
    return num.toFixed(2);
  }

  function sanitizeInteger(value: string) {
    return value.replace(/[^0-9]/g, "");
  }

  function formatCPF(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0,3)}.${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0,3)}.${digits.slice(3,6)}.${digits.slice(6)}`;
    return `${digits.slice(0,3)}.${digits.slice(3,6)}.${digits.slice(6,9)}-${digits.slice(9)}`;
  }

  function formatPhone(value: string) {
    const d = value.replace(/\D/g, "");
    if (d.length <= 2) return d;
    if (d.length <= 6) return `(${d.slice(0,2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;
    return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7,11)}`;
  }

  function onChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const target = e.target as HTMLInputElement;
    const { id, value } = target;
    setForm((s) => {
      const next: any = { ...s };
      if (id === "valorPromissoria") {
        const cleaned = sanitizeDecimal(value);
        next[id] = cleaned;
        const num = parseFloat(cleaned || "0");
        next.valorExtensoPromissoria = numberToWordsPt(num);
      } else if (id === "parcelasCount") {
        next[id] = sanitizeInteger(value);
      } else if (id === "diaEmissaoPromissoria" || id === "diaVencimentoPromissoria" || id === "v1_dia" || id === "v2_dia" || id === "v3_dia") {
        next[id] = sanitizeDay(value);
      } else if (id === "mesEmissaoPromissoria" || id === "mesVencimentoPromissoria" || id === "v1_mes" || id === "v2_mes" || id === "v3_mes") {
        next[id] = sanitizeMonth(value);
      } else if (id === "v1_valor" || id === "v2_valor" || id === "v3_valor") {
        next[id] = sanitizeDecimal(value);
      } else {
        next[id] = value;
      }
      return next;
    });
  }

  function onItemChange(index: number, key: keyof Item, value: string) {
    setForm((s) => {
      const items = s.items.slice();
      const nextItem = { ...items[index] } as any;
      if (key === "qtd") nextItem.qtd = sanitizeInteger(value);
      else if (key === "precoUnit") nextItem.precoUnit = sanitizeDecimal(value);
      else nextItem[key] = value;

      const qtdNum = parseFloat(nextItem.qtd || "0");
      const priceNum = parseFloat((nextItem.precoUnit || "").toString().replace(/,/g, ".") || "0");
      nextItem.total = (isNaN(qtdNum) || isNaN(priceNum)) ? "0.00" : (qtdNum * priceNum).toFixed(2);

      items[index] = nextItem;
      const sum = items.reduce((acc, it) => acc + parseFloat((it.total || "0").toString().replace(/,/g, ".")), 0);
      return { ...s, items, totalCondicional: sum.toFixed(2) } as any;
    });
  }

  function addItem() {
    setForm((s) => {
      if (s.items.length >= 15) return s;
      const items = [...s.items, { qtd: "", descricao: "", precoUnit: "", total: "" }];
      const sum = items.reduce((acc, it) => acc + parseFloat((it.total || "0").toString().replace(/,/g, ".")), 0);
      return { ...s, items, totalCondicional: sum.toFixed(2) };
    });
  }

  function removeItem(index: number) {
    setForm((s) => {
      if (index === 0) return s;
      const items = s.items.filter((_, i) => i !== index);
      const sum = items.reduce((acc, it) => acc + parseFloat((it.total || "0").toString().replace(/,/g, ".")), 0);
      return { ...s, items, totalCondicional: sum.toFixed(2) };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiClient.gerarPdfRelatorio(form)
      if (!res.success) {
        alert(`Erro ao gerar PDF: ${res.error}`)
        return
      }
      const blob = res.data as Blob
      const url = URL.createObjectURL(blob)
      window.open(url)
      setTimeout(() => URL.revokeObjectURL(url), 1000 * 60)
    } catch (err) {
      console.error(err)
      alert("Erro inesperado ao gerar PDF")
    }
  }

  return (
    <div className="max-w-6xl mx-auto bg-card p-6 rounded-md shadow">
      <h1 className="text-2xl font-semibold mb-4">Impressão</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="diaEmissaoPromissoria" className="block text-sm font-medium mb-1">Dia</label>
            <Input id="diaEmissaoPromissoria" value={form.diaEmissaoPromissoria} onChange={onChange} inputMode="numeric" />
          </div>

          <div>
            <label htmlFor="mesEmissaoPromissoria" className="block text-sm font-medium mb-1">Mês</label>
            <Input id="mesEmissaoPromissoria" value={form.mesEmissaoPromissoria} onChange={onChange} inputMode="numeric" />
          </div>

          <div>
            <label htmlFor="anoEmissaoPromissoria" className="block text-sm font-medium mb-1">Ano</label>
            <Input id="anoEmissaoPromissoria" value={form.anoEmissaoPromissoria} onChange={onChange} inputMode="numeric" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="telefoneCliente" className="block text-sm font-medium mb-1">Telefone</label>
            <Input id="telefoneCliente" value={form.telefoneCliente} onChange={onChange} onBlur={(e) => setForm(s => ({ ...s, telefoneCliente: formatPhone((e.target as HTMLInputElement).value) }))} />
          </div>

          <div>
            <label htmlFor="paymentMethod" className="block text-sm font-medium mb-1">Método de pagamento</label>
            <select id="paymentMethod" value={form.paymentMethod} onChange={onChange} className="w-full">
              <option value="">—</option>
              <option value="credpar">Credpar</option>
              <option value="cartao">Cartão</option>
            </select>
          </div>

          <div>
            <label htmlFor="parcelasCount" className="block text-sm font-medium mb-1">Parcelas (nº)</label>
            <Input id="parcelasCount" value={form.parcelasCount} onChange={onChange} inputMode="numeric" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
          <div>
            <label htmlFor="atendenteName" className="block text-sm font-medium mb-1">Atendente</label>
            <Input id="atendenteName" value={form.atendenteName} onChange={onChange} />
          </div>

          <div>
            <label htmlFor="numeroPromissoria" className="block text-sm font-medium mb-1">Nº Promissória</label>
            <Input id="numeroPromissoria" value={form.numeroPromissoria} onChange={onChange} inputMode="numeric" />
          </div>
        </div>

        <section>
          <h2 className="text-lg font-medium mb-3">Promissória - vencimento</h2>
          <div className="grid grid-cols-3 gap-4">
            <Input id="diaVencimentoPromissoria" placeholder="Dia" value={form.diaVencimentoPromissoria} onChange={onChange} inputMode="numeric" />
            <Input id="mesVencimentoPromissoria" placeholder="Mês" value={form.mesVencimentoPromissoria} onChange={onChange} inputMode="numeric" />
            <Input id="anoVencimentoPromissoria" placeholder="Ano" value={form.anoVencimentoPromissoria} onChange={onChange} inputMode="numeric" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <Input id="valorPromissoria" placeholder="Valor (formatado)" value={form.valorPromissoria} onChange={onChange} inputMode="decimal" onBlur={(e) => setForm(s => ({ ...s, valorPromissoria: formatDecimalFixed((e.target as HTMLInputElement).value) }))} />
            <Input id="valorExtensoPromissoria" placeholder="Valor por extenso" value={form.valorExtensoPromissoria} onChange={onChange} />
          </div>
        </section>

        <section>
          <h2 className="text-lg font-medium mb-3">Cliente / Emitente</h2>
          <div className="grid grid-cols-3 gap-4">
            <Input id="emitenteCliente" placeholder="Emitente" value={form.emitenteCliente} onChange={onChange} />
            <Input id="cpfCnpjCliente" placeholder="CPF / CNPJ" value={form.cpfCnpjCliente} onChange={onChange} onBlur={(e) => setForm(s => ({ ...s, cpfCnpjCliente: formatCPF((e.target as HTMLInputElement).value) }))} />
            <Input id="telefoneCliente2" placeholder="Telefone extra" value={form.telefoneCliente2} onChange={onChange} onBlur={(e) => setForm(s => ({ ...s, telefoneCliente2: formatPhone((e.target as HTMLInputElement).value) }))} />
          </div>
          <div className="mt-3">
            <Input id="enderecoCliente" placeholder="Endereço" value={form.enderecoCliente} onChange={onChange} />
          </div>
        </section>

        <section>
          <h2 className="text-lg font-medium mb-3">Condicional / Itens</h2>
          <div className="space-y-3">
            {form.items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-1">
                  <label className="text-xs">Qtd</label>
                  <Input value={it.qtd} onChange={(e) => onItemChange(idx, "qtd", e.target.value)} inputMode="numeric" />
                </div>
                <div className="col-span-6">
                  <label className="text-xs">Descrição</label>
                  <Input value={it.descricao} onChange={(e) => onItemChange(idx, "descricao", e.target.value)} />
                </div>
                <div className="col-span-2">
                  <label className="text-xs">Preço Unit.</label>
                  <Input
                    value={it.precoUnit}
                    onChange={(e) => onItemChange(idx, "precoUnit", e.target.value)}
                    onBlur={(e) => onItemChange(idx, "precoUnit", formatDecimalFixed((e.target as HTMLInputElement).value))}
                    inputMode="decimal"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-xs">Total</label>
                  <Input value={it.total} readOnly />
                </div>
                <div className="col-span-1">
                  <Button type="button" variant="ghost" onClick={() => removeItem(idx)} disabled={idx === 0}>Rem</Button>
                </div>
              </div>
            ))}

            <div className="flex gap-2">
              <Button type="button" onClick={addItem}>Adicionar item</Button>
              <div className="text-sm text-muted-foreground mt-2">Máx 15 itens</div>
            </div>

            <div className="mt-3 w-1/3">
              <Input id="totalCondicional" placeholder="Total condicional" value={form.totalCondicional} readOnly />
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-lg font-medium mb-3">Parcelas</h2>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">1ª Parcela - Dia</label>
              <Input id="v1_dia" value={form.v1_dia} onChange={onChange} inputMode="numeric" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">1ª Parcela - Mês</label>
              <Input id="v1_mes" value={form.v1_mes} onChange={onChange} inputMode="numeric" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">1ª Parcela - Ano</label>
              <Input id="v1_ano" value={form.v1_ano} onChange={onChange} inputMode="numeric" />
            </div>
          </div>
          <div className="mt-2">
            <label className="block text-sm font-medium mb-1">1ª Parcela - Valor</label>
            <Input id="v1_valor" value={form.v1_valor} onChange={onChange} inputMode="decimal" onBlur={(e) => setForm(s => ({ ...s, v1_valor: formatDecimalFixed((e.target as HTMLInputElement).value) }))} />
          </div>

          <div className="grid grid-cols-3 gap-4 mt-4">
            <div>
              <label className="block text-sm font-medium mb-1">2ª Parcela - Dia</label>
              <Input id="v2_dia" value={form.v2_dia} onChange={onChange} inputMode="numeric" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">2ª Parcela - Mês</label>
              <Input id="v2_mes" value={form.v2_mes} onChange={onChange} inputMode="numeric" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">2ª Parcela - Ano</label>
              <Input id="v2_ano" value={form.v2_ano} onChange={onChange} inputMode="numeric" />
            </div>
          </div>
          <div className="mt-2">
            <label className="block text-sm font-medium mb-1">2ª Parcela - Valor</label>
            <Input id="v2_valor" value={form.v2_valor} onChange={onChange} inputMode="decimal" onBlur={(e) => setForm(s => ({ ...s, v2_valor: formatDecimalFixed((e.target as HTMLInputElement).value) }))} />
          </div>

          <div className="grid grid-cols-3 gap-4 mt-4">
            <div>
              <label className="block text-sm font-medium mb-1">3ª Parcela - Dia</label>
              <Input id="v3_dia" value={form.v3_dia} onChange={onChange} inputMode="numeric" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">3ª Parcela - Mês</label>
              <Input id="v3_mes" value={form.v3_mes} onChange={onChange} inputMode="numeric" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">3ª Parcela - Ano</label>
              <Input id="v3_ano" value={form.v3_ano} onChange={onChange} inputMode="numeric" />
            </div>
          </div>
          <div className="mt-2">
            <label className="block text-sm font-medium mb-1">3ª Parcela - Valor</label>
            <Input id="v3_valor" value={form.v3_valor} onChange={onChange} inputMode="decimal" onBlur={(e) => setForm(s => ({ ...s, v3_valor: formatDecimalFixed((e.target as HTMLInputElement).value) }))} />
          </div>
        </section>

        <section>
          <h2 className="text-lg font-medium mb-3">Avalista (opcional)</h2>
          <div className="grid grid-cols-2 gap-4">
            <Input id="avalistaName" placeholder="Nome" value={form.avalistaName} onChange={onChange} />
            <Input id="avalistaCpfCnpj" placeholder="CPF / CNPJ" value={form.avalistaCpfCnpj} onChange={onChange} onBlur={(e) => setForm(s => ({ ...s, avalistaCpfCnpj: formatCPF((e.target as HTMLInputElement).value) }))} />
            <Input id="avalistaTelefone" placeholder="Telefone" value={form.avalistaTelefone} onChange={onChange} onBlur={(e) => setForm(s => ({ ...s, avalistaTelefone: formatPhone((e.target as HTMLInputElement).value) }))} />
            <Input id="avalistaEndereco" placeholder="Endereço" value={form.avalistaEndereco} onChange={onChange} />
          </div>
        </section>

        <div className="flex items-center gap-2">
          <Button type="submit">Preparar / Imprimir</Button>
          <Button type="button" variant="secondary" onClick={() => setForm(makeInitial())}>Limpar</Button>
        </div>
      </form>
    </div>
  )
}

export default RelatoriosForm
