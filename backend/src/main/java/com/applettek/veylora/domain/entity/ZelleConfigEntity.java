package com.applettek.veylora.domain.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "zelle_config")
public class ZelleConfigEntity {

    @Id
    private Short id = 1;

    @Column(name = "enabled", nullable = false)
    private boolean enabled = false;

    @Column(name = "business_display_name", nullable = false, length = 120)
    private String businessDisplayName;

    @Column(name = "zelle_handle", nullable = false, length = 120)
    private String zelleHandle = "";

    @Column(name = "verification_notice", nullable = false, length = 500)
    private String verificationNotice;

    @Column(name = "updated_by_uid", nullable = false, length = 128)
    private String updatedByUid;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }

    public Short getId() { return id; }
    public void setId(Short id) { this.id = id; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public String getBusinessDisplayName() { return businessDisplayName; }
    public void setBusinessDisplayName(String businessDisplayName) { this.businessDisplayName = businessDisplayName; }
    public String getZelleHandle() { return zelleHandle; }
    public void setZelleHandle(String zelleHandle) { this.zelleHandle = zelleHandle; }
    public String getVerificationNotice() { return verificationNotice; }
    public void setVerificationNotice(String verificationNotice) { this.verificationNotice = verificationNotice; }
    public String getUpdatedByUid() { return updatedByUid; }
    public void setUpdatedByUid(String updatedByUid) { this.updatedByUid = updatedByUid; }
    public Instant getUpdatedAt() { return updatedAt; }
}
