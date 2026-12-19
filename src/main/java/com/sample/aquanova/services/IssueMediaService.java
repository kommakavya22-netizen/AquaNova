package com.sample.aquanova.services;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.sample.aquanova.exceptions.ForbiddenOperationException;
import com.sample.aquanova.exceptions.ResourceNotFoundException;
import com.sample.aquanova.models.IssueEvent;
import com.sample.aquanova.models.IssueMedia;
import com.sample.aquanova.models.IssueMediaContent;
import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.repo.IssueMediaContentRepository;
import com.sample.aquanova.repo.IssueEventRepository;
import com.sample.aquanova.repo.IssueMediaRepository;
import com.sample.aquanova.repo.IssueRepository;
import com.sample.aquanova.repo.WorkOrderRepository;
import com.sample.aquanova.security.CurrentUserService;

@Service
public class IssueMediaService {

    private final IssueMediaRepository mediaRepository;
    private final IssueMediaContentRepository contentRepository;
    private final IssueEventRepository eventRepository;
    private final IssueRepository issueRepository;
    private final WorkOrderRepository workOrderRepository;
    private final ImageStorageService storageService;
    private final CurrentUserService currentUserService;
    private final DuplicateDetectionService duplicateDetectionService;

    public IssueMediaService(
            IssueMediaRepository mediaRepository,
            IssueMediaContentRepository contentRepository,
            IssueEventRepository eventRepository,
            IssueRepository issueRepository,
            WorkOrderRepository workOrderRepository,
            ImageStorageService storageService,
            CurrentUserService currentUserService,
            DuplicateDetectionService duplicateDetectionService) {

        this.mediaRepository = mediaRepository;
        this.contentRepository = contentRepository;
        this.eventRepository = eventRepository;
        this.issueRepository = issueRepository;
        this.workOrderRepository = workOrderRepository;
        this.storageService = storageService;
        this.currentUserService = currentUserService;
        this.duplicateDetectionService = duplicateDetectionService;
    }

    @Transactional
    public IssueMedia uploadReportImage(
            Long issueId, MultipartFile file) {

        currentUserService.requireRole("REPORTER");

        WaterIssue issue = getIssue(issueId);

        currentUserService.requireOwnership(
                issue.getReporter().getId());

        if (!"OPEN".equals(issue.getStatus())
                && !"DUPLICATE".equals(issue.getStatus())) {

            throw new IllegalStateException(
                    "Report is no longer accepting complaint photos");
        }

        return saveMedia(issue, null, "REPORT", file);
    }

    @Transactional
    public IssueMedia uploadRepairImage(
            Long workOrderId,
            String evidenceType,
            MultipartFile file) {

        currentUserService.requireRole("TECHNICIAN");

        WorkOrder order = workOrderRepository
                .findById(workOrderId)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Work order not found"));

        currentUserService.requireOwnership(
                order.getTechnician().getId());

        String type = evidenceType.trim()
                .toUpperCase(Locale.ROOT);

        if (!"BEFORE_REPAIR".equals(type)
                && !"AFTER_REPAIR".equals(type)) {

            throw new IllegalArgumentException(
                    "Invalid repair evidence type");
        }

        if ("BEFORE_REPAIR".equals(type)) {

            if (!"ASSIGNED".equals(order.getStatus())
                    && !"IN_PROGRESS".equals(order.getStatus())
                    && !"VERIFICATION_FAILED".equals(
                            order.getStatus())) {

                throw new IllegalStateException(
                        "Before-repair photo cannot be uploaded now");
            }
        }

        if ("AFTER_REPAIR".equals(type)
                && !"IN_PROGRESS".equals(order.getStatus())) {

            throw new IllegalStateException(
                    "Work order must be in progress");
        }

        return saveMedia(
                order.getIssue(), order, type, file);
    }

    private IssueMedia saveMedia(
            WaterIssue issue,
            WorkOrder order,
            String evidenceType,
            MultipartFile file) {

        ImageStorageService.StoredImage stored =
                storageService.storeImage(file);

        IssueMedia media = new IssueMedia();

        media.setIssue(issue);
        media.setWorkOrder(order);
        media.setUploadedBy(
                currentUserService.getCurrentUser());

        media.setFileName(stored.fileName());
        media.setMediaType(stored.mediaType());
        media.setFileSize(stored.fileSize());
        media.setImageHash(stored.imageHash());

        media.setEvidenceType(evidenceType);
        media.setUploadedAt(LocalDateTime.now());

        IssueMedia saved = mediaRepository.save(media);
        contentRepository.save(
                new IssueMediaContent(saved, stored.content()));
        IssueEvent event = new IssueEvent();
        event.setIssue(issue);
        event.setWorkOrder(order);
        event.setPerformedBy(saved.getUploadedBy());
        event.setEventType("MEDIA_UPLOADED");
        event.setDescription(
                evidenceType + " photograph uploaded (media ID "
                        + saved.getId() + ").");
        eventRepository.save(event);
        if ("REPORT".equals(evidenceType)) {
            duplicateDetectionService.findPossibleDuplicates(issue);
        }
        return saved;
    }

    @Transactional(readOnly = true)
    public List<IssueMedia> getIssueImages(Long issueId) {

        WaterIssue issue = getIssue(issueId);

        checkIssueAccess(issue);

        return mediaRepository.findByIssue(issue);
    }

    @Transactional(readOnly = true)
    public IssueMedia getMedia(Long mediaId) {

        IssueMedia media = mediaRepository
                .findById(mediaId)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Image not found"));

        checkIssueAccess(media.getIssue());

        return media;
    }

    @Transactional(readOnly = true)
    public byte[] getMediaContent(Long mediaId) {
        IssueMedia media = getMedia(mediaId);
        return readContent(media);
    }

    @Transactional(readOnly = true)
    public byte[] readContent(IssueMedia media) {
        return contentRepository.findById(media.getId())
                .map(IssueMediaContent::getContent)
                .orElseGet(() -> {
                    if (media.getFilePath() == null
                            || media.getFilePath().isBlank()) {
                        throw new ResourceNotFoundException(
                                "Image content not found");
                    }
                    return storageService.loadLegacyImage(
                            media.getFilePath());
                });
    }

    private WaterIssue getIssue(Long issueId) {

        return issueRepository.findById(issueId)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Issue not found"));
    }

    private void checkIssueAccess(WaterIssue issue) {

        User user = currentUserService.getCurrentUser();

        if ("COORDINATOR".equals(user.getRole())) {
            return;
        }

        if ("REPORTER".equals(user.getRole())) {

            currentUserService.requireOwnership(
                    issue.getReporter().getId());

            return;
        }

        if ("TECHNICIAN".equals(user.getRole())) {

            WaterIssue mainIssue =
                    issue.getCanonicalIssue() == null
                    ? issue
                    : issue.getCanonicalIssue();

            boolean assigned = workOrderRepository
                    .findByIssue(mainIssue)
                    .stream()
                    .anyMatch(order ->
                        user.getId().equals(
                            order.getTechnician().getId()));

            if (assigned) {
                return;
            }
        }

        throw new ForbiddenOperationException(
                "You cannot access these images");
    }
}