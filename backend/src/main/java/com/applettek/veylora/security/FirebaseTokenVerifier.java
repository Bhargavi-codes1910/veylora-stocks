package com.applettek.veylora.security;

import com.google.firebase.auth.FirebaseToken;

public interface FirebaseTokenVerifier {
    VerifiedFirebaseToken verify(String idToken) throws InvalidFirebaseTokenException;

    record VerifiedFirebaseToken(
            String uid,
            String email,
            boolean emailVerified,
            String displayName
    ) {
        public static VerifiedFirebaseToken from(FirebaseToken token) {
            return new VerifiedFirebaseToken(
                    token.getUid(),
                    token.getEmail(),
                    token.isEmailVerified(),
                    token.getName()
            );
        }
    }

    class InvalidFirebaseTokenException extends Exception {
        public InvalidFirebaseTokenException(String message, Throwable cause) {
            super(message, cause);
        }

        public InvalidFirebaseTokenException(String message) {
            super(message);
        }
    }
}
