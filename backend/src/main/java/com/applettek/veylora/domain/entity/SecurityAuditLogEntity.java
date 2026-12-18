package com.applettek.veylora.domain.entity;

import com.applettek.veylora.domain.enums.AuditOutcome;
import com.applettek.veylora.domain.enums.CountryCode;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "security_audit_logs")
public class SecurityAuditLogEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "actor_uid", nullable = false, length = 128)
    private String actorUid;

    @Column(name = "action", nullable = false, length = 64)
    private String action;

    @Column(name = "resource", nullable = false, length = 128)
    private String resource;

    @Enumerated(EnumType.STRING)
    @Column(name = "country", nullable = false, length = 2)
    private CountryCode country = CountryCode.US;

    @Enumerated(EnumType.STRING)
    @Column(name = "outcome", nullable = false, length = 16)
    private AuditOutcome outcome;

    @Column(name = "client_ip_hash", length = 64)
    private String clientIpHash;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getActorUid() { return actorUid; }
    public void setActorUid(String actorUid) { this.actorUid = actorUid; }
    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }
    public String getResource() { return resource; }
    public void setResource(String resource) { this.resource = resource; }
    public CountryCode getCountry() { return country; }
    public void setCountry(CountryCode country) { this.country = country; }
    public AuditOutcome getOutcome() { return outcome; }
    public void setOutcome(AuditOutcome outcome) { this.outcome = outcome; }
    public String getClientIpHash() { return clientIpHash; }
    public void setClientIpHash(String clientIpHash) { this.clientIpHash = clientIpHash; }
    public Instant getCreatedAt() { return createdAt; }
}
