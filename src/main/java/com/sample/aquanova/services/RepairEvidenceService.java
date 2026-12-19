package com.sample.aquanova.services;

import java.util.List;

import org.springframework.stereotype.Service;

import com.sample.aquanova.models.IssueMedia;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.repo.IssueMediaRepository;

@Service
public class RepairEvidenceService {

    private final IssueMediaRepository mediaRepository;
    private final IssueMediaService mediaService;

    public RepairEvidenceService(
            IssueMediaRepository mediaRepository,
            IssueMediaService mediaService) {

        this.mediaRepository = mediaRepository;
        this.mediaService = mediaService;
    }

    public void validateRepairEvidence(WorkOrder order) {

        List<IssueMedia> images =
                mediaRepository.findByWorkOrder(order);

        List<IssueMedia> beforeImages = images.stream()
                .filter(image ->
                    "BEFORE_REPAIR".equals(
                        image.getEvidenceType()))
                .filter(this::hasValidHash)
                .toList();

        List<IssueMedia> afterImages = images.stream()
                .filter(image ->
                    "AFTER_REPAIR".equals(
                        image.getEvidenceType()))
                .filter(this::hasValidHash)
                .filter(image ->
                    order.getStartedAt() != null
                    && image.getUploadedAt() != null
                    && !image.getUploadedAt()
                        .isBefore(order.getStartedAt()))
                .toList();

        if (beforeImages.isEmpty()) {

            throw new IllegalStateException(
                    "Before-repair photograph is required");
        }

        if (afterImages.isEmpty()) {

            throw new IllegalStateException(
                    "After-repair photograph is required "
                    + "for the current repair attempt");
        }

        for (IssueMedia before : beforeImages) {

            for (IssueMedia after : afterImages) {

                if (!before.getImageHash()
                        .equals(after.getImageHash())) {

                    return;
                }
            }
        }

        throw new IllegalStateException(
                "Before and after repair photographs "
                + "must be different");
    }

    private boolean hasValidHash(IssueMedia image) {
        if (image.getImageHash() == null
                || image.getImageHash().isBlank()) {
            return false;
        }
        mediaService.readContent(image);
        return true;
    }
}