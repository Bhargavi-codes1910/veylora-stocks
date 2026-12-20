
package com.applettek.veylora.security;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(
        prefix = "veylora.firebase",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class FirebaseAdminTokenVerifier implements FirebaseTokenVerifier {

    private final FirebaseAuth firebaseAuth;

    public FirebaseAdminTokenVerifier(FirebaseAuth firebaseAuth) {
        this.firebaseAuth = firebaseAuth;
    }

    @Override
    public VerifiedFirebaseToken verify(String idToken)
            throws InvalidFirebaseTokenException {
        try {
            FirebaseToken decoded = firebaseAuth.verifyIdToken(idToken);

            if (decoded.getUid() == null || decoded.getUid().isBlank()) {
                throw new InvalidFirebaseTokenException("Missing UID in token.");
            }

            return VerifiedFirebaseToken.from(decoded);

        } catch (FirebaseAuthException ex) {
            throw new InvalidFirebaseTokenException(
                    "Invalid or expired Firebase ID token.", ex
            );
        }
    }
}
