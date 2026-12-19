package com.sample.aquanova.models;

import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "user_profiles")
@Getter
@Setter
public class UserProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "phone_number", length = 40)
    private String phoneNumber;

    @Column(name = "alternate_phone_number", length = 40)
    private String alternatePhoneNumber;

    @Column(length = 500)
    private String address;

    @Column(length = 150)
    private String department;

    @Column(name = "employee_id", length = 80, unique = true)
    private String employeeId;

    @Column(length = 120)
    private String designation;

    @Column(name = "joining_date")
    private LocalDate joiningDate;

    @Column(name = "experience_years")
    private Double experienceYears;

    @Column(columnDefinition = "TEXT")
    private String skills;

    @Column(name = "service_area", length = 250)
    private String serviceArea;

    @Column(name = "service_area_latitude")
    private Double serviceAreaLatitude;

    @Column(name = "service_area_longitude")
    private Double serviceAreaLongitude;

    @Column(name = "availability_status", length = 20)
    private String availabilityStatus;

    @Column(name = "max_active_assignments")
    private Integer maxActiveAssignments;

    @Column(name = "location_consent", nullable = false)
    private Boolean locationConsent = false;

    @Column(name = "current_latitude")
    private Double currentLatitude;

    @Column(name = "current_longitude")
    private Double currentLongitude;

    @Column(name = "gps_accuracy_meters")
    private Double gpsAccuracyMeters;

    @Column(name = "location_updated_at")
    private LocalDateTime locationUpdatedAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        if (locationConsent == null) {
            locationConsent = false;
        }
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
