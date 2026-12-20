
package com.applettek.veylora.security;

import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConditionalOnProperty(
        prefix = "veylora.firebase",
        name = "enabled",
        havingValue = "false"
)
public class DisabledFirebaseTokenVerifierConfig {

    @Bean
    @ConditionalOnMissingBean(FirebaseTokenVerifier.class)
    public FirebaseTokenVerifier disabledFirebaseTokenVerifier() {
        return idToken -> {
            throw new FirebaseTokenVerifier.InvalidFirebaseTokenException(
                    "Firebase authentication is currently disabled."
            );
        };
    }
}
