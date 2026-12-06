package com.darijatranslator.security;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.security.enterprise.credential.Credential;
import jakarta.security.enterprise.credential.UsernamePasswordCredential;
import jakarta.security.enterprise.identitystore.CredentialValidationResult;
import jakarta.security.enterprise.identitystore.IdentityStore;
import java.util.Set;

@ApplicationScoped
public class CustomIdentityStore implements IdentityStore {

    @Override
    public CredentialValidationResult validate(Credential credential) {
        if (credential instanceof UsernamePasswordCredential upc) {
            if ("admin".equals(upc.getCaller()) && "darija2026".equals(upc.getPasswordAsString())) {
                return new CredentialValidationResult("admin", Set.of("USER"));
            }
        }
        return CredentialValidationResult.INVALID_RESULT;
    }
}