package com.darijatranslator.resource;

import com.darijatranslator.dto.TranslateRequest;
import com.darijatranslator.dto.TranslateResponse;
import com.darijatranslator.service.GeminiService;
import jakarta.inject.Inject;
import jakarta.json.Json;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/translate")
@Consumes(MediaType.APPLICATION_JSON + ";charset=UTF-8")
@Produces(MediaType.APPLICATION_JSON + ";charset=UTF-8")
public class TranslatorResource {

    @Inject
    private GeminiService geminiService;

    @POST
    public Response translate(TranslateRequest request) {
        if (request == null || request.getText() == null || request.getText().isBlank()) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity("{\"error\": \"Text is required\"}")
                    .build();
        }

        try {
            String darija = geminiService.translateToDarija(request.getText());
            return Response.ok(new TranslateResponse(request.getText(), darija)).build();
        } catch (Exception e) {
            String errorMsg = (e.getMessage() != null) ? e.getMessage() : e.toString();
            String jsonError = Json.createObjectBuilder()
                    .add("error", errorMsg)
                    .build()
                    .toString();
            return Response.status(Response.Status.BAD_GATEWAY)
                    .entity(jsonError)
                    .build();
        }
    }
}