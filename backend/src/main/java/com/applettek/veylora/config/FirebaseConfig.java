
package com.applettek.veylora.config;
import com.applettek.veylora.security.FirebaseAdminTokenVerifier;
import com.applettek.veylora.security.FirebaseTokenVerifier;
import com.google.auth.oauth2.AccessToken;
import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.FirebaseAuth;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.time.Instant;
import java.util.Date;

@Configuration
public class FirebaseConfig {

    private static final Logger log =
            LoggerFactory.getLogger(FirebaseConfig.class);

    @Bean
    @ConditionalOnProperty(
            name = "veylora.firebase.enabled",
            havingValue = "true",
            matchIfMissing = true
    )
    public FirebaseApp firebaseApp(
            @Value("${veylora.firebase.project-id:}") String projectId
    ) throws IOException {

        if (!FirebaseApp.getApps().isEmpty()) {
            return FirebaseApp.getInstance();
        }

        FirebaseOptions.Builder builder = FirebaseOptions.builder();

        if (projectId != null && !projectId.isBlank()) {
            builder.setProjectId(projectId.trim());
        }

        try {
            builder.setCredentials(
                    GoogleCredentials.getApplicationDefault()
            );
        } catch (IOException ex) {
            if (projectId == null || projectId.isBlank()) {
                throw new IllegalStateException(
                        "Configure FIREBASE_PROJECT_ID or Firebase credentials.",
                        ex
                );
            }

            log.warn(
                    "Application Default Credentials unavailable; initializing public-key ID token verification only for project {}.",
                    projectId.trim()
            );

            builder.setCredentials(
                    GoogleCredentials.create(
                            new AccessToken(
                                    "public-jwks-verification-only",
                                    Date.from(Instant.now().plusSeconds(3600))
                            )
                    )
            );
        }

        return FirebaseApp.initializeApp(builder.build());
    }

    @Bean
    @ConditionalOnProperty(
            name = "veylora.firebase.enabled",
            havingValue = "true",
            matchIfMissing = true
    )
    public FirebaseAuth firebaseAuth(FirebaseApp firebaseApp) {
        return FirebaseAuth.getInstance(firebaseApp);
    } 
    @Bean
    @ConditionalOnProperty(
            name = "veylora.firebase.enabled",
            havingValue = "true",
            matchIfMissing = true
    )
    public FirebaseTokenVerifier firebaseAdminTokenVerifier(FirebaseAuth firebaseAuth) {
        return new FirebaseAdminTokenVerifier(firebaseAuth);
    }

   @Bean
@ConditionalOnProperty(
        name = "veylora.firebase.enabled",
        havingValue = "false"
)
public FirebaseTokenVerifier fallbackFirebaseTokenVerifier() {
    return idToken -> {
        throw new FirebaseTokenVerifier.InvalidFirebaseTokenException(
                "Firebase authentication is disabled."
        );
    };
}
}
