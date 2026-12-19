package com.sample.aquanova.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public class CompletionRequest {

    @NotBlank
    @Size(max = 1000)
    private String repairNotes;

    @NotNull
    private Double latitude;

    @NotNull
    private Double longitude;

    @PositiveOrZero
    private Double gpsAccuracyMeters;

    private Boolean leakageStopped;

    private Boolean pipeChecked;

    public CompletionRequest() {}

    public String getRepairNotes() { return repairNotes; }
    public void setRepairNotes(String repairNotes) {
        this.repairNotes = repairNotes;
    }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public Double getGpsAccuracyMeters() { return gpsAccuracyMeters; }
    public void setGpsAccuracyMeters(Double gpsAccuracyMeters) {
        this.gpsAccuracyMeters = gpsAccuracyMeters;
    }

    public Boolean getLeakageStopped() { return leakageStopped; }
    public void setLeakageStopped(Boolean leakageStopped) {
        this.leakageStopped = leakageStopped;
    }

    public Boolean getPipeChecked() { return pipeChecked; }
    public void setPipeChecked(Boolean pipeChecked) {
        this.pipeChecked = pipeChecked;
    }
}