package com.schemesathi.document.service;

import com.schemesathi.common.exception.BadRequestException;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Component;

/**
 * Reads the text of a PDF, one page at a time, so we can tell users the page number of every answer.
 * Note: scanned PDFs (photos of paper) contain no text, so they come back empty. See docs/decisions-and-roadmap.md.
 */
@Component
public class PdfTextExtractor {

    public record PageText(int pageNumber, String text) {
    }

    public List<PageText> extractPages(byte[] pdfBytes) {
        try (PDDocument document = Loader.loadPDF(pdfBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            List<PageText> pages = new ArrayList<>();

            for (int pageNumber = 1; pageNumber <= document.getNumberOfPages(); pageNumber++) {
                stripper.setStartPage(pageNumber);
                stripper.setEndPage(pageNumber);
                String text = stripper.getText(document).trim();
                if (!text.isEmpty()) {
                    pages.add(new PageText(pageNumber, text));
                }
            }
            return pages;
        } catch (IOException e) {
            throw new BadRequestException("This file could not be read as a PDF.");
        }
    }
}
