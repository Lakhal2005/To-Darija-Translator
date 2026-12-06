package com.darijatranslator.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.json.Json;
import jakarta.json.JsonArray;
import jakarta.json.JsonObject;
import jakarta.json.JsonReader;
import java.io.StringReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.List;

@ApplicationScoped
public class GeminiService {

    private static final String BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models/";

    private static final List<String> MODELS = List.of(
            "gemini-3.1-flash-lite",
            "gemini-2.5-flash-lite",
            "gemma-4-31b-it",
            "gemini-3.5-flash-lite",
            "gemini-3.6-flash",
            "gemini-4-hydrogen"
    );

    private final HttpClient httpClient = HttpClient.newHttpClient();

    public String translateToDarija(String text) throws Exception {
        String apiKey = System.getenv("GEMINI_API_KEY");
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("GEMINI_API_KEY environment variable is missing");
        }

        String prompt = "You are a professional translator. Detect the source language and translate the following text " +
                "into natural Moroccan Arabic dialect (Darija) using Arabic script. " +
                "Return ONLY the translated text with no explanations, notes, or extra words.\n\nText: " + text;

        JsonObject payload = Json.createObjectBuilder()
                .add("contents", Json.createArrayBuilder()
                        .add(Json.createObjectBuilder()
                                .add("parts", Json.createArrayBuilder()
                                        .add(Json.createObjectBuilder().add("text", prompt)))))
                .add("generationConfig", Json.createObjectBuilder()
                        .add("temperature", 0.3))
                .build();

        String lastError = "No available Gemini model succeeded.";

        for (String model : MODELS) {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(BASE_URL + model + ":generateContent"))
                    .header("Content-Type", "application/json; charset=UTF-8")
                    .header("x-goog-api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(payload.toString(), StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));

            if (response.statusCode() == 200) {
                return extractResponseText(response.body());
            }

            lastError = "Gemini API error (" + response.statusCode() + ") on " + model + ": " + response.body();

            if (response.statusCode() != 429 && response.statusCode() != 404) {
                break;
            }
        }

        throw new RuntimeException(lastError);
    }

    private String extractResponseText(String responseBody) {
        try (JsonReader reader = Json.createReader(new StringReader(responseBody))) {
            JsonObject root = reader.readObject();
            JsonArray parts = root.getJsonArray("candidates")
                    .getJsonObject(0)
                    .getJsonObject("content")
                    .getJsonArray("parts");

            for (int i = parts.size() - 1; i >= 0; i--) {
                JsonObject part = parts.getJsonObject(i);
                if (!part.getBoolean("thought", false) && part.containsKey("text")) {
                    return part.getString("text").trim();
                }
            }
            return parts.getJsonObject(0).getString("text").trim();
        }
    }
}