package com.promissoria_condicional.controller;

import com.promissoria_condicional.service.PdfService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.Locale;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
@CrossOrigin(origins = "*")
public class ReportsController {

    @Autowired
    private PdfService pdfService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @PostMapping(value = "/generate", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> generate(@RequestBody Map<String, Object> form) {
        try {
            // flatten/serialize values into map<string,string> to avoid JSON deserialization errors
            Map<String, String> flat = new HashMap<>();
            for (Map.Entry<String, Object> e : form.entrySet()) {
                Object v = e.getValue();
                if (v == null) continue;
                if (v instanceof String) {
                    flat.put(e.getKey(), (String) v);
                } else if (v instanceof Number || v instanceof Boolean) {
                    flat.put(e.getKey(), String.valueOf(v));
                } else if (v instanceof List) {
                    List<?> list = (List<?>) v;
                    // if this is a list of simple values, join them; if it's a list of objects (items), expand into per-row fields
                    boolean simple = list.stream().allMatch(it -> it == null || it instanceof String || it instanceof Number || it instanceof Boolean);
                    if (simple) {
                        String joined = list.stream().map(it -> it == null ? "" : String.valueOf(it)).collect(Collectors.joining(", "));
                        flat.put(e.getKey(), joined);
                    } else {
                        // special-case: condicional items array -> expand into per-row PDF fields
                        boolean allMaps = list.stream().allMatch(it -> it == null || it instanceof Map);
                        if (allMaps && ("itens".equalsIgnoreCase(e.getKey()) || "items".equalsIgnoreCase(e.getKey()))) {
                            int maxRows = 15;
                            for (int i = 0; i < Math.min(list.size(), maxRows); i++) {
                                Object obj = list.get(i);
                                if (!(obj instanceof Map)) continue;
                                Map<?,?> item = (Map<?,?>) obj;
                                Object descObj = item.get("descricaoProduto");
                                if (descObj == null) descObj = item.get("descricao");
                                String descricao = descObj == null ? "" : String.valueOf(descObj);
                                Object qtdObj = item.get("qtd");
                                if (qtdObj == null) qtdObj = item.get("quantidade");
                                String qtdStr = qtdObj == null ? "1" : String.valueOf(qtdObj);
                                Object codigoObj = item.get("codigoProduto");
                                if (codigoObj == null) codigoObj = item.get("codigo");
                                String codigo = codigoObj == null ? "" : String.valueOf(codigoObj);
                                // try to pick unit price from common keys sent by frontend
                                Object unitObj = item.get("precoUnit");
                                if (unitObj == null) unitObj = item.get("precoUnitario");
                                if (unitObj == null) unitObj = item.get("valorUnitario");
                                if (unitObj == null) unitObj = item.get("valorUnit");
                                if (unitObj == null) unitObj = item.get("valor");
                                double unit = 0d;
                                try {
                                    if (unitObj instanceof Number) unit = ((Number) unitObj).doubleValue();
                                    else if (unitObj != null) unit = Double.parseDouble(String.valueOf(unitObj));
                                } catch (Exception ignored) {}
                                // total may be provided explicitly in the item; prefer it
                                Object totObj = item.get("total");
                                if (totObj == null) totObj = item.get("valorTotal");
                                double total = 0d;
                                try {
                                    if (totObj instanceof Number) total = ((Number) totObj).doubleValue();
                                    else if (totObj != null) total = Double.parseDouble(String.valueOf(totObj));
                                } catch (Exception ignored) {}
                                // if total missing, compute from qty * unit
                                double qtdD = 1d;
                                try { qtdD = Double.parseDouble(qtdStr.replace(',', '.')); } catch (Exception ignored) {}
                                if (total <= 0d) total = unit * qtdD;
                                String unitFmt = String.format(new Locale("pt", "BR"), "%.2f", unit).replace('.', ',');
                                String totalFmt = String.format(new Locale("pt", "BR"), "%.2f", total).replace('.', ',');
                                // PDF expects description column as CODE + ' ' + DESCRIPTION
                                String descCol = (codigo != null && !codigo.isEmpty() ? codigo + " " : "") + (descricao != null ? descricao : "");
                                String idx = String.valueOf(i + 1);
                                flat.put("QTD ITENS CONDICIONAL " + idx, qtdStr == null || qtdStr.isEmpty() ? "1" : qtdStr);
                                flat.put("DESCRICAO PROD CONDICIONAL " + idx, descCol);
                                flat.put("PRECO UNIT " + idx, unitFmt);
                                flat.put("TOTAL PROD CONDICIONAL " + idx, totalFmt);
                            }
                        } else {
                            flat.put(e.getKey(), objectMapper.writeValueAsString(v));
                        }
                    }
                } else {
                    flat.put(e.getKey(), objectMapper.writeValueAsString(v));
                }
            }

            // --- Alias & normalization helpers ---
            // propagate emission date fields to generic date fields and vice-versa
            copyIfPresent(flat, "diaEmissaoPromissoria", "DIA EMISSÃO PROMISSORIA", "DIA DATA");
            copyIfPresent(flat, "mesEmissaoPromissoria", "MÊS EMISSÃO PROMISSORIA", "MÊS DATA");
            copyIfPresent(flat, "anoEmissaoPromissoria", "ANO EMISSÃO PROMISSORIA", "ANO DATA");

            // propagate promissoria vencimento -> generic vencimento fields
            copyIfPresent(flat, "diaVencimentoPromissoria", "DIA VENCIMENTO PROMISSORIA", "DIA VENCIMENTO");
            copyIfPresent(flat, "mesVencimentoPromissoria", "MÊS VENCIMENTO PROMISSORIA", "MÊS VENCIMENTO");
            copyIfPresent(flat, "anoVencimentoPromissoria", "ANO VENCIMENTO PROMISSORIA", "ANO VENCIMENTO");

            // fill EXTENSO promissoria fields from vencimento values (month as name)
            String diaVencProm = flat.get("DIA VENCIMENTO PROMISSORIA");
            if ((diaVencProm == null || diaVencProm.isEmpty()) && flat.get("DIA VENCIMENTO") != null) diaVencProm = flat.get("DIA VENCIMENTO");
            if (diaVencProm != null && !diaVencProm.isEmpty()) flat.put("DIA EXTENSO PROMISSORIA", diaVencProm);

            String anoVencProm = flat.get("ANO VENCIMENTO PROMISSORIA");
            if ((anoVencProm == null || anoVencProm.isEmpty()) && flat.get("ANO VENCIMENTO") != null) anoVencProm = flat.get("ANO VENCIMENTO");
            if (anoVencProm != null && !anoVencProm.isEmpty()) flat.put("ANO EXTENSO PROMISSORIA", anoVencProm);

            String mesVencProm = flat.get("MÊS VENCIMENTO PROMISSORIA");
            if ((mesVencProm == null || mesVencProm.isEmpty()) && flat.get("MÊS VENCIMENTO") != null) mesVencProm = flat.get("MÊS VENCIMENTO");
            String mesNome = null;
            if (mesVencProm != null && !mesVencProm.isEmpty()) {
                try {
                    int mi = Integer.parseInt(mesVencProm.trim());
                    String[] meses = {"Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"};
                    if (mi >= 1 && mi <= 12) mesNome = meses[mi-1];
                } catch (NumberFormatException ex) {
                    // if already text, try to capitalize first letter
                    mesNome = mesVencProm.substring(0,1).toUpperCase() + (mesVencProm.length()>1?mesVencProm.substring(1):"");
                }
            }
            if (mesNome != null) flat.put("MÊS EXTENSO PROMISSORIA", mesNome);

            // telefone: accept combined or separate; produce DDD TELEFONE and TELEFONE variants
            handlePhoneAliases(flat, "telefoneCliente", "DDD TELEFONE CLIENTE", "TELEFONE CLIENTE", "DDD TELEFONE", "TELEFONE");
            handlePhoneAliases(flat, "telefone", "DDD TELEFONE", "TELEFONE", null, null);
            // additional phone (telefone extra) -> map to 2 DDD / 2 TELEFONE CLIENTE
            String tel2 = flat.get("telefoneCliente2");
            if (tel2 != null && !tel2.isEmpty()) {
                processPhoneString(flat, tel2, "2 DDD CLIENTE", "2 TELEFONE CLIENTE", null, null);
            }

            // also map common frontend keys to exact PDF field names
            mapIfPresent(flat, "valorPromissoria", "VALOR PROMISSORIA?");
            // also set numeric value field (no currency symbol)
            mapIfPresent(flat, "valorPromissoria", "VALOR NUMERICO PROMISSORIA");
            mapIfPresent(flat, "valorExtensoPromissoria", "VALOR EXTENSO PROMISSORIA");

            // map atendente from frontend form
            mapIfPresent(flat, "atendenteName", "NOME ATENDENTE");

            // map avalista fields (template may not contain these coords; harmless to set)
            mapIfPresent(flat, "avalistaName", "NOME AVALISTA");
            mapIfPresent(flat, "avalistaCpfCnpj", "CPF/CNPJ AVALISTA");
            // handle avalista phone: accept combined or separate and produce DDD + TELEFONE fields
            handlePhoneAliases(flat, "avalistaTelefone", "DDD TELEFONE AVALISTA", "TELEFONE AVALISTA", null, null);
            mapIfPresent(flat, "avalistaEndereco", "ENDERECO AVALISTA");

            // normalize numeric value: strip currency symbol like R$ to avoid duplicating template symbol
            String vn = flat.get("VALOR NUMERICO PROMISSORIA");
            if (vn != null && !vn.isEmpty()) {
                vn = vn.replace("R$", "").replace("r$", "").replace("R ", "").replace("$", "").trim();
                flat.put("VALOR NUMERICO PROMISSORIA", vn);
            }

            // map vencimentos v1/v2/v3 (from frontend) into PDF specific fields
            for (int vi = 1; vi <= 3; vi++) {
                String prefix = "v" + vi + "_";
                mapIfPresent(flat, prefix + "dia", vi + " DIA VENCIMENTO CONDICIONAL");
                mapIfPresent(flat, prefix + "mes", vi + " MÊS VENCIMENTO CONDICIONAL");
                mapIfPresent(flat, prefix + "ano", vi + " ANO VENCIMENTO CONDICIONAL");
                // value: format to pt-BR decimal comma if provided
                String valKey = prefix + "valor";
                String val = flat.get(valKey);
                if (val != null && !val.isEmpty()) {
                    try {
                        double dv = Double.parseDouble(val.replace(',', '.'));
                        String fmt = String.format(new Locale("pt", "BR"), "%.2f", dv).replace('.', ',');
                        flat.put(vi + " VALOR VENCIMENTO CONDICIONAL", fmt);
                    } catch (Exception ignored) {
                        flat.put(vi + " VALOR VENCIMENTO CONDICIONAL", val);
                    }
                }
            }

            // parcelas: determine which PDF field to fill based on payment method
            String parcelasCount = flat.get("parcelasCount");
            String paymentMethod = flat.get("paymentMethod");
            if (parcelasCount != null && !parcelasCount.isEmpty() && paymentMethod != null) {
                String pm = paymentMethod.toLowerCase();
                if (pm.contains("credpar") || pm.contains("cred") || pm.contains("credi")) {
                    flat.put("PARCELAS CREDPAR?", parcelasCount);
                } else if (pm.contains("cart") || pm.contains("cartao") || pm.contains("carta")) {
                    flat.put("PARCELAS CARTÃO?", parcelasCount);
                } else {
                    // default: put into generic parcelas field if present
                    flat.put("PARCELAS CREDPAR?", parcelasCount);
                }
            }

            // debug: print expanded item fields if present (helps verify mapping to PDF coords)
            try {
                var debugList = flat.entrySet().stream()
                    .filter(en -> en.getKey().startsWith("DESCRICAO PROD") || en.getKey().startsWith("PRECO UNIT") || en.getKey().startsWith("TOTAL PROD") || en.getKey().startsWith("QTD ITENS CONDICIONAL"))
                    .collect(Collectors.toList());
                if (!debugList.isEmpty()) System.err.println("[PDF DEBUG] expanded item fields: " + debugList);
            } catch (Exception ignored) {}

            // map numeroPromissoria and totalCondicional if provided by frontend
            mapIfPresent(flat, "numeroPromissoria", "Nº PROMISSORIA");
            mapIfPresent(flat, "totalCondicional", "TOTAL CONDICIONAL");

            byte[] pdf = pdfService.generatePdf(flat);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDispositionFormData("inline", "promissoria.pdf");
            return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null);
        }
    }

    // copy from frontendKey -> pdfFieldName and also uppercased PDF general name if needed
    private void copyIfPresent(Map<String, String> flat, String frontendKey, String pdfFieldName, String alternatePdfField) {
        String v = flat.get(frontendKey);
        if (v != null && !v.isEmpty()) {
            flat.put(pdfFieldName, v);
            if (alternatePdfField != null) flat.put(alternatePdfField, v);
        } else {
            // if generic exists, populate specific
            String gen = flat.get(alternatePdfField);
            if (gen != null && !gen.isEmpty()) flat.put(pdfFieldName, gen);
        }
    }

    private void mapIfPresent(Map<String, String> flat, String frontendKey, String pdfFieldName) {
        String v = flat.get(frontendKey);
        if (v != null && !v.isEmpty()) flat.put(pdfFieldName, v);
    }

    private void handlePhoneAliases(Map<String, String> flat, String frontendKey, String pdfDddField, String pdfPhoneField, String altDddField, String altPhoneField) {
        String v = flat.get(frontendKey);
        if (v != null && !v.isEmpty()) {
            processPhoneString(flat, v, pdfDddField, pdfPhoneField, altDddField, altPhoneField);
        } else {
            // try to fill from generic telefone or telefoneCliente variants
            String generic = flat.get("telefone") != null ? flat.get("telefone") : flat.get("TELEFONE");
            if (generic != null && !generic.isEmpty()) {
                processPhoneString(flat, generic, pdfDddField, pdfPhoneField, altDddField, altPhoneField);
            }
        }
    }

    private void processPhoneString(Map<String, String> flat, String value, String pdfDddField, String pdfPhoneField, String altDddField, String altPhoneField) {
        if (value == null || value.isEmpty()) return;
        String digits = value.replaceAll("\\D", "");
        if (digits.length() >= 10) {
            String ddd = digits.substring(0, 2);
            String rest = digits.substring(2);
            if (pdfDddField != null) flat.put(pdfDddField, ddd);
            if (pdfPhoneField != null) flat.put(pdfPhoneField, formatPhone(rest));
            if (altDddField != null) flat.put(altDddField, ddd);
            if (altPhoneField != null) flat.put(altPhoneField, formatPhone(rest));
        } else if (digits.length() >= 8) {
            if (pdfPhoneField != null) flat.put(pdfPhoneField, formatPhone(digits));
            if (altPhoneField != null) flat.put(altPhoneField, formatPhone(digits));
        } else {
            if (pdfPhoneField != null) flat.put(pdfPhoneField, value);
            if (altPhoneField != null) flat.put(altPhoneField, value);
        }
    }

    private String formatPhone(String digits) {
        if (digits == null) return "";
        if (digits.length() <= 2) return digits;
        if (digits.length() <= 6) return digits;
        if (digits.length() <= 10) return String.format("%s-%s", digits.substring(0, digits.length()-4), digits.substring(digits.length()-4));
        return digits;
    }
}
