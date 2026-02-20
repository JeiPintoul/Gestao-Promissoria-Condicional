package com.promissoria_condicional.service;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType0Font;
import java.awt.Color;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.font.PDFont;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.nio.file.Files;
import java.text.Normalizer;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Serviço responsável pela geração de PDFs de promissórias e condicionais.
 * 
 * Funcionalidades principais:
 * - Geração de PDF a partir de template com campos mapeados
 * - Controle de overflow de texto com:
 *   - Word wrap (quebra de linha) configurável por tipo de campo
 *   - Redução automática de fonte para textos longos
 *   - Limite máximo de linhas para evitar sobreposição
 *   - Truncamento com reticências (...) quando necessário
 * 
 * Tipos de campos com tratamento especial:
 * - VALOR EXTENSO: até 80 caracteres por linha, máx. 3 linhas
 * - DESCRIÇÃO PRODUTO: até 50 caracteres, máx. 1 linha (truncado)
 * - ENDEREÇO: até 40 caracteres, máx. 2 linhas
 * - VALORES NUMÉRICOS: redução adaptativa de fonte
 * 
 * @author Sistema Promissória Condicional
 * @version 1.1.0
 */
@Service
public class PdfService {

    private static final String FOLDER_NAME = "promissoria-pdfs";
    private static final int KEEP_LAST = 20;

    private Map<String, FieldCoord> coords = new HashMap<>();

    @PostConstruct
    public void init() {
        // populate coords in-code (preferred over external JSON for deterministic mapping)
        populateDefaultCoords();
    }

    private void populateDefaultCoords() {
        coords = new LinkedHashMap<>();
        coords.put("DIA DATA", new FieldCoord(65.0, 771.0, 1));
        coords.put("MÊS DATA", new FieldCoord(104.0, 771.0, 1));
        coords.put("ANO DATA", new FieldCoord(140.0, 771.0, 1));
        coords.put("DDD TELEFONE", new FieldCoord(254.0, 771.0, 1));
        coords.put("TELEFONE", new FieldCoord(275.0, 771.0, 1));
        coords.put("DIA VENCIMENTO", new FieldCoord(447.0, 771.0, 1));
        coords.put("MÊS VENCIMENTO", new FieldCoord(483.0, 771.0, 1));
        coords.put("ANO VENCIMENTO", new FieldCoord(516.0, 771.0, 1));
        coords.put("PARCELAS CREDPAR?", new FieldCoord(63.0, 731.0, 1));
        coords.put("PARCELAS CARTÃO?", new FieldCoord(63.0, 712.0, 1));
        coords.put("NOME ATENDENTE", new FieldCoord(458.0, 693.0, 1));
        coords.put("Nº PROMISSORIA", new FieldCoord(79.0, 636.0, 1));
        coords.put("MÊS VENCIMENTO PROMISSORIA", new FieldCoord(412.0, 636.0, 1));
        coords.put("DIA VENCIMENTO PROMISSORIA", new FieldCoord(365.0, 636.0, 1));
        coords.put("ANO VENCIMENTO PROMISSORIA", new FieldCoord(496.0, 636.0, 1));
        coords.put("VALOR NUMERICO PROMISSORIA", new FieldCoord(448.0, 610.0, 1));
        coords.put("DIA EXTENSO PROMISSORIA", new FieldCoord(95.0, 587.0, 1));
        coords.put("MÊS EXTENSO PROMISSORIA", new FieldCoord(170.0, 587.0, 1));
        coords.put("ANO EXTENSO PROMISSORIA", new FieldCoord(264.0, 587.0, 1));
        coords.put("VALOR PROMISSORIA?", new FieldCoord(338.0, 587.0, 1));
        coords.put("VALOR EXTENSO PROMISSORIA", new FieldCoord(211.0, 535.0, 1));
        coords.put("DIA EMISSÃO PROMISSORIA", new FieldCoord(438.0, 496.0, 1));
        coords.put("MÊS EMISSÃO PROMISSORIA", new FieldCoord(468.0, 496.0, 1));
        coords.put("ANO EMISSÃO PROMISSORIA", new FieldCoord(491.0, 496.0, 1));
        coords.put("EMITENTE (CLIENTE)", new FieldCoord(96.0, 476.0, 1));
        coords.put("CPF/CNPJ CLIENTE", new FieldCoord(104.0, 453.0, 1));
        coords.put("DDD TELEFONE CLIENTE", new FieldCoord(307.0, 453.0, 1));
        coords.put("TELEFONE CLIENTE", new FieldCoord(333.0, 453.0, 1));
        coords.put("2 DDD CLIENTE", new FieldCoord(428.0, 453.0, 1));
        coords.put("2 TELEFONE CLIENTE", new FieldCoord(452.0, 453.0, 1));
        coords.put("ENDERECO CLIENTE", new FieldCoord(101.0, 432.0, 1));
        // Avalista fields (added per user request)
        coords.put("NOME AVALISTA", new FieldCoord(86.0, 354.0, 1));
        coords.put("CPF/CNPJ AVALISTA", new FieldCoord(106.0, 338.0, 1));
        coords.put("DDD TELEFONE AVALISTA", new FieldCoord(312.0, 338.0, 1));
        coords.put("TELEFONE AVALISTA", new FieldCoord(331.0, 338.0, 1));
        coords.put("ENDERECO AVALISTA", new FieldCoord(100.0, 318.0, 1));
        // base row (row 1) and following rows (max 15) for condicional items; Y decreases by 14 per row
        final float baseY = 244.0f;
        final float rowStep = 14.0f;
        final int maxRows = 15;
        for (int r = 0; r < maxRows; r++) {
            float y = baseY - (r * rowStep);
            int idx = r + 1;
            coords.put(String.format("QTD ITENS CONDICIONAL %d", idx), new FieldCoord(41.0, y, 1));
            coords.put(String.format("DESCRICAO PROD CONDICIONAL %d", idx), new FieldCoord(85.0, y, 1));
            coords.put(String.format("PRECO UNIT %d", idx), new FieldCoord(293.0, y, 1));
            coords.put(String.format("TOTAL PROD CONDICIONAL %d", idx), new FieldCoord(348.0, y, 1));
        }
        coords.put("TOTAL CONDICIONAL", new FieldCoord(362.0, 30.0, 1));
        coords.put("1 DIA VENCIMENTO CONDICIONAL", new FieldCoord(453.0, 225.0, 1));
        coords.put("1 MÊS VENCIMENTO CONDICIONAL", new FieldCoord(481.0, 225.0, 1));
        coords.put("1 ANO VENCIMENTO CONDICIONAL", new FieldCoord(509.0, 225.0, 1));
        coords.put("1 VALOR VENCIMENTO CONDICIONAL", new FieldCoord(434.0, 204.0, 1));
        coords.put("2 DIA VENCIMENTO CONDICIONAL", new FieldCoord(454.0, 156.0, 1));
        coords.put("2 MÊS VENCIMENTO CONDICIONAL", new FieldCoord(480.0, 156.0, 1));
        coords.put("2 ANO VENCIMENTO CONDICIONAL", new FieldCoord(508.0, 156.0, 1));
        coords.put("2 VALOR VENCIMENTO CONDICIONAL", new FieldCoord(434.0, 136.0, 1));
        coords.put("3 DIA VENCIMENTO CONDICIONAL", new FieldCoord(454.0, 88.0, 1));
        coords.put("3 MÊS VENCIMENTO CONDICIONAL", new FieldCoord(482.0, 88.0, 1));
        coords.put("3 ANO VENCIMENTO CONDICIONAL", new FieldCoord(508.0, 88.0, 1));
        coords.put("3 VALOR VENCIMENTO CONDICIONAL", new FieldCoord(435.0, 68.0, 1));
    }

    public byte[] generatePdf(Map<String, String> values) throws Exception {
        // try to load template from classpath
        InputStream templateStream = getClass().getResourceAsStream("/pdf/CONDICIONAL 10-11.pdf");
        PDDocument doc;
        if (templateStream != null) {
            byte[] pdfBytes = templateStream.readAllBytes();
            templateStream.close();
            doc = Loader.loadPDF(pdfBytes);
        } else {
            // fallback: create one-page document
            doc = new PDDocument();
            doc.addPage(new PDPage());
        }

        try {
            final float fontSize = 8f;
            // Carrega fonte Arial do classpath (resources/pdf/arial.ttf) para funcionar no Docker
            InputStream fontStream = getClass().getResourceAsStream("/pdf/arial.ttf");
            if (fontStream == null) {
                throw new RuntimeException("Fonte arial.ttf não encontrada em resources/pdf/");
            }
            final PDFont fontToUse = PDType0Font.load(doc, fontStream);

            // Build normalized map of coords keys to allow matching incoming form keys
            Map<String, FieldCoord> normalizedCoords = new HashMap<>();
            Map<String, String> normalizedToOriginal = new HashMap<>();
            for (Map.Entry<String, FieldCoord> e : coords.entrySet()) {
                String orig = e.getKey();
                String norm = normalizeKey(orig);
                normalizedCoords.put(norm, e.getValue());
                normalizedToOriginal.put(norm, orig);
            }

            // group fields by page so we open one content stream per page
            // inner map keyed by coordinate string to avoid multiple writes to same coordinate (replace with latest)
            Map<Integer, Map<String, FieldWrite>> perPage = new HashMap<>();
            for (Map.Entry<String, String> incoming : values.entrySet()) {
                String inKey = incoming.getKey();
                String text = incoming.getValue();
                if (text == null || text.isEmpty()) continue; // leave blank if not provided
                String normIn = normalizeKey(inKey);
                FieldCoord fc = normalizedCoords.get(normIn);
                if (fc == null) {
                    // try without plural/special chars
                    String alt = normIn.replaceAll("[^A-Z0-9 ]", "").trim();
                    fc = normalizedCoords.get(alt);
                }
                if (fc == null) {
                    // also try exact original key
                    if (coords.containsKey(inKey)) fc = coords.get(inKey);
                }
                if (fc == null) continue; // no matching coordinate for this incoming key
                int pageIndex = Math.max(0, fc.page - 1);
                if (pageIndex >= doc.getNumberOfPages()) continue;
                // determine an original coordinate key (if available) to detect right alignment
                String origKey = normalizedToOriginal.get(normIn);
                if (origKey == null) {
                    // try to find the original key by matching coordinates
                    for (Map.Entry<String, FieldCoord> e : coords.entrySet()) {
                        FieldCoord cand = e.getValue();
                        if (Math.abs(cand.x - fc.x) < 0.001 && Math.abs(cand.y - fc.y) < 0.001 && cand.page == fc.page) {
                            origKey = e.getKey();
                            break;
                        }
                    }
                }
                if (origKey == null) origKey = inKey;
                String upperOrig = origKey == null ? "" : origKey.toUpperCase();
                // Default: left-align (text starts at coordinate and extends to the right).
                // We only enable right-alignment for very specific numeric columns when necessary.
                boolean rightAlign = false;
                String coordKey = String.format("%.3f|%.3f|%d", fc.x, fc.y, fc.page);
                // per-field tuning: some promissoria numeric fields live inside tight boxes.
                // We want the numeric promissoria fields to START at the coordinate and extend to the RIGHT
                // (left-aligned), similarly to the EXTENSO behavior the user preferred.
                float perFieldMaxWidth = -1f; // negative means use default
                boolean perFieldStripCurrency = false;
                float perFieldRightPadding = 0f;
                String u = upperOrig;
                boolean finalRightAlign = rightAlign;
                // Configurações específicas por tipo de campo
                int perFieldMaxLines = 0; // 0 = sem limite de linhas
                
                // per-field currency stripping and max width tuning for numeric columns (keep right alignment)
                if (u.contains("VALOR NUMERICO PROMISSORIA") || u.contains("VALOR PROMISSORIA")) {
                    perFieldMaxWidth = 140f;
                    perFieldStripCurrency = true; // template may draw the currency glyph
                    perFieldRightPadding = 4f;
                    // keep left-aligned so text starts at coordinate and extends right
                    finalRightAlign = false;
                }
                // explicit vencimento value columns should be left-aligned but strip currency glyph if present
                if (u.contains("VALOR VENCIMENTO VENCIMENTO") || u.contains("VALOR VENCIMENTO CONDICIONAL") || u.matches("\\d+ VALOR VENCIMENTO CONDICIONAL")) {
                    perFieldMaxWidth = 90f;
                    perFieldStripCurrency = true;
                    perFieldRightPadding = 3f;
                    finalRightAlign = false;
                }
                if (u.startsWith("PRECO UNIT") || u.contains("PRECO UNIT") || u.contains("TOTAL PROD")) {
                    perFieldMaxWidth = 110f;
                    perFieldStripCurrency = true;
                    perFieldRightPadding = 0f; // left-aligned: no right padding needed
                    // make price columns left-aligned (start at coord and extend right)
                    finalRightAlign = false;
                }
                if (u.equals("TOTAL CONDICIONAL") || u.contains("TOTAL CONDICIONAL")) {
                    perFieldMaxWidth = 160f;
                    perFieldStripCurrency = true;
                    perFieldRightPadding = 4f;
                    // keep TOTAL CONDICIONAL left-aligned (starts at coord and extends right)
                    finalRightAlign = false;
                }
                // Campos de descrição de produtos: limitar a 1 linha para evitar sobreposição com linhas adjacentes
                if (u.contains("DESCRICAO PROD CONDICIONAL") || u.contains("DESCRICAO PRODUTO")) {
                    perFieldMaxLines = 1; // truncar em 1 linha
                }
                // Campo de valor por extenso: permitir mais linhas (texto longo)
                if (u.contains("VALOR EXTENSO") || u.contains("EXTENSO PROMISSORIA")) {
                    perFieldMaxLines = 3; // até 3 linhas
                }
                // Campos de endereço: permitir 2 linhas
                if (u.contains("ENDERECO")) {
                    perFieldMaxLines = 2;
                }
                perPage.computeIfAbsent(pageIndex, k -> new HashMap<>()).put(coordKey, new FieldWrite((float) fc.x, (float) fc.y, text, finalRightAlign, perFieldMaxWidth, perFieldStripCurrency, perFieldRightPadding, upperOrig, perFieldMaxLines));
            }
            for (Map.Entry<Integer, Map<String, FieldWrite>> p : perPage.entrySet()) {
                PDPage page = doc.getPage(p.getKey());
                // convert inner map to list and sort by Y descending so higher text is written first
                List<FieldWrite> writes = new ArrayList<>(p.getValue().values());
                writes.sort(Comparator.comparingDouble((FieldWrite fw) -> fw.y).reversed());
                try (PDPageContentStream cs = new PDPageContentStream(doc, page, PDPageContentStream.AppendMode.APPEND, true, true)) {
                    cs.setNonStrokingColor(Color.BLACK);
                    for (FieldWrite fw : writes) {
                        float x = fw.x;
                        float y = fw.y;
                        boolean isRight = fw.rightAlign;
                        
                        // Detecta se é campo de valor por extenso baseado no NOME do campo (não no conteúdo)
                        boolean fwIsExtenso = fw.fieldName.contains("EXTENSO");
                        // Detecta se é campo de descrição de produto (precisa de limite maior de caracteres)
                        boolean fwIsDescricao = fw.fieldName.contains("DESCRICAO");
                        // Detecta se é campo de endereço (precisa de limite mais restrito)
                        boolean fwIsEndereco = fw.fieldName.contains("ENDERECO");
                        
                        // Define limite de caracteres por linha baseado no tipo de campo
                        int wrapLimit;
                        if (fwIsExtenso) {
                            wrapLimit = 80; // Valor por extenso: 80 caracteres
                        } else if (fwIsDescricao) {
                            wrapLimit = 50; // Descrição de produto: 50 caracteres
                        } else if (fwIsEndereco) {
                            wrapLimit = 55; // Endereço: 55 caracteres (ajustado para caber na área disponível)
                        } else {
                            wrapLimit = 40; // Outros campos: 40 caracteres
                        }
                        
                        // Para campos right-aligned, não faz wrap (mantém em uma linha)
                        List<String> lines = isRight ? List.of(fw.text.trim()) : wrapTextSimple(fw.text, wrapLimit);
                        
                        // Aplica limite de linhas se configurado (evita overflow sobre outras linhas)
                        if (fw.maxLines > 0 && lines.size() > fw.maxLines) {
                            // Trunca e adiciona reticências na última linha permitida
                            List<String> truncated = new ArrayList<>(lines.subList(0, fw.maxLines));
                            String lastLine = truncated.get(truncated.size() - 1);
                            // Se ainda há mais conteúdo, adiciona indicador de truncamento
                            if (lastLine.length() > 3) {
                                lastLine = lastLine.substring(0, lastLine.length() - 3) + "...";
                            } else {
                                lastLine = lastLine + "...";
                            }
                            truncated.set(truncated.size() - 1, lastLine);
                            lines = truncated;
                        }
                        
                        for (int i = 0; i < lines.size(); i++) {
                            String line = lines.get(i);
                            // adaptive font sizing for long values to avoid overlap
                            float usedFontSize = fontSize;
                            
                            // Definir largura máxima baseada no tipo de campo
                            float MAX_WIDTH;
                            if (isRight) {
                                // Campos right-aligned: usar configuração existente ou padrão
                                MAX_WIDTH = (fw.maxWidth > 0) ? fw.maxWidth : 200f;
                            } else if (fwIsDescricao) {
                                // Campos de descrição: largura fixa para área do produto
                                MAX_WIDTH = 200f; // espaço horizontal disponível para descrição
                            } else if (fwIsExtenso) {
                                // Valor por extenso: área mais larga
                                MAX_WIDTH = 300f;
                            } else if (fwIsEndereco) {
                                // Endereço: largura limitada para evitar ultrapassar margens
                                MAX_WIDTH = 520f; // margem direita segura para área de endereço
                            } else {
                                // Outros campos left-aligned: sem redução automática
                                MAX_WIDTH = 400f;
                            }
                            
                            // Aplicar redução de fonte adaptativa para todos os campos (não só right-aligned)
                            final float MIN_FONT = 5f;
                            float textWidth = (float) (fontToUse.getStringWidth(line) / 1000.0 * usedFontSize);
                            while (textWidth > MAX_WIDTH && usedFontSize > MIN_FONT) {
                                usedFontSize -= 0.5f;
                                textWidth = (float) (fontToUse.getStringWidth(line) / 1000.0 * usedFontSize);
                            }
                            
                            // defensive: strip leading currency symbol if present (template may already draw it)
                            if (fw.stripCurrency && line != null) {
                                if (line.startsWith("R$")) line = line.substring(2).trim();
                                if (line.startsWith("R$")) line = line.substring(2).trim();
                            }
                            cs.beginText();
                            cs.setFont(fontToUse, usedFontSize);
                            if (isRight) {
                                    float tw = (float) (fontToUse.getStringWidth(line) / 1000.0 * usedFontSize);
                                    // apply a small extra padding so text doesn't touch template glyphs
                                    cs.newLineAtOffset(x - tw - fw.rightPadding, y - (i * (usedFontSize + 1)));
                            } else {
                                cs.newLineAtOffset(x, y - (i * (usedFontSize + 1)));
                            }
                            cs.showText(line);
                            cs.endText();
                        }
                    }
                }
            }

            // save to temp folder
            File dir = new File(System.getProperty("java.io.tmpdir"), FOLDER_NAME);
            if (!dir.exists()) dir.mkdirs();
            String filename = String.format("promissoria-%d-%s.pdf", Instant.now().toEpochMilli(), UUID.randomUUID().toString().substring(0, 8));
            File out = new File(dir, filename);
            try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
                doc.save(baos);
                Files.write(out.toPath(), baos.toByteArray());
                // cleanup older
                cleanupOldFiles(dir);
                return baos.toByteArray();
            }
        } finally {
            doc.close();
        }
    }

    private void cleanupOldFiles(File dir) {
        try {
            File[] files = dir.listFiles((d, name) -> name.endsWith(".pdf"));
            if (files == null || files.length <= KEEP_LAST) return;
            List<File> sorted = Arrays.stream(files).sorted(Comparator.comparingLong(File::lastModified).reversed()).collect(Collectors.toList());
            for (int i = KEEP_LAST; i < sorted.size(); i++) {
                try {
                    sorted.get(i).delete();
                } catch (Exception ignored) {}
            }
        } catch (Exception ignored) {}
    }

    // helper class for coordinates mapping
    public static class FieldCoord {
        public double x;
        public double y;
        public int page;

        public FieldCoord() { }

        public FieldCoord(double x, double y, int page) {
            this.x = x; this.y = y; this.page = page;
        }
    }

    // internal helper to represent a write operation
    private static class FieldWrite {
        final float x;
        final float y;
        final String text;
        final boolean rightAlign;
        final float maxWidth; // <=0 means use default
        final boolean stripCurrency;
        final float rightPadding;
        final String fieldName; // nome do campo para detecção de tipo
        final int maxLines; // número máximo de linhas permitido (0 = sem limite)
        
        FieldWrite(float x, float y, String text, boolean rightAlign, float maxWidth, boolean stripCurrency, float rightPadding, String fieldName, int maxLines) {
            this.x = x;
            this.y = y;
            this.text = text;
            this.rightAlign = rightAlign;
            this.maxWidth = maxWidth;
            this.stripCurrency = stripCurrency;
            this.rightPadding = rightPadding;
            this.fieldName = fieldName != null ? fieldName : "";
            this.maxLines = maxLines;
        }
    }

    // very small and conservative wrapper: split by whitespace into chunks not exceeding maxChars
    private static List<String> wrapTextSimple(String text, int maxChars) {
        if (text == null) return List.of();
        text = text.trim();
        if (text.length() <= maxChars) return List.of(text);
        List<String> out = new ArrayList<>();
        String[] parts = text.split("\\s+");
        StringBuilder cur = new StringBuilder();
        for (String p : parts) {
            if (cur.length() + p.length() + 1 <= maxChars) {
                if (cur.length() > 0) cur.append(' ');
                cur.append(p);
            } else {
                if (cur.length() > 0) {
                    out.add(cur.toString());
                    cur.setLength(0);
                }
                if (p.length() > maxChars) {
                    // hard break long word
                    int idx = 0;
                    while (idx < p.length()) {
                        int end = Math.min(p.length(), idx + maxChars);
                        out.add(p.substring(idx, end));
                        idx = end;
                    }
                } else {
                    cur.append(p);
                }
            }
        }
        if (cur.length() > 0) out.add(cur.toString());
        return out;
    }

    private static String normalizeKey(String s) {
        if (s == null) return "";
        // insert spaces before camelCase transitions
        String step = s.replaceAll("([a-z])([A-Z])", "$1 $2");
        // replace underscores and dashes with space
        step = step.replaceAll("[_\\-]+", " ");
        // remove diacritics
        String normalized = Normalizer.normalize(step, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        // remove non-alphanumeric except spaces
        normalized = normalized.replaceAll("[^A-Za-z0-9 ]", " ");
        // collapse spaces and uppercase
        normalized = normalized.trim().replaceAll("\\s+", " ").toUpperCase(Locale.ROOT);
        return normalized;
    }
}
