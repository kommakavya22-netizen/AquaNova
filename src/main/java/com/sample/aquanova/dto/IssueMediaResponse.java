package com.sample.aquanova.dto;

import java.time.LocalDateTime;

import com.sample.aquanova.models.IssueMedia;

public record IssueMediaResponse(
        Long id,
        String fileName,
        String mediaType,
        String evidenceType,
        Long fileSize,
        String imageHash,
        LocalDateTime uploadedAt) {

    public static IssueMediaResponse from(IssueMedia media) {
        return new IssueMediaResponse(
                media.getId(),
                media.getFileName(),
                media.getMediaType(),
                media.getEvidenceType(),
                media.getFileSize(),
                media.getImageHash(),
                media.getUploadedAt());
    }
}
