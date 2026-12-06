package com.darijatranslator.dto;

public class TranslateResponse {

    private String originalText;
    private String darijaText;

    public TranslateResponse() {
    }

    public TranslateResponse(String originalText, String darijaText) {
        this.originalText = originalText;
        this.darijaText = darijaText;
    }

    public String getOriginalText() {
        return originalText;
    }

    public void setOriginalText(String originalText) {
        this.originalText = originalText;
    }

    public String getDarijaText() {
        return darijaText;
    }

    public void setDarijaText(String darijaText) {
        this.darijaText = darijaText;
    }
}