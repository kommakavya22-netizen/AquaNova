package com.sample.aquanova.services;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.multipart.MultipartFile;

import com.sample.aquanova.models.IssueMedia;
import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.repo.IssueEventRepository;
import com.sample.aquanova.repo.IssueMediaContentRepository;
import com.sample.aquanova.repo.IssueMediaRepository;
import com.sample.aquanova.repo.IssueRepository;
import com.sample.aquanova.repo.WorkOrderRepository;
import com.sample.aquanova.security.CurrentUserService;

@ExtendWith(MockitoExtension.class)
class IssueMediaServiceTest {

    @Mock
    private IssueMediaRepository mediaRepository;

    @Mock
    private IssueMediaContentRepository contentRepository;

    @Mock
    private IssueEventRepository eventRepository;

    @Mock
    private IssueRepository issueRepository;

    @Mock
    private WorkOrderRepository workOrderRepository;

    @Mock
    private ImageStorageService storageService;

    @Mock
    private CurrentUserService currentUserService;

    @Mock
    private DuplicateDetectionService duplicateDetectionService;

    @Mock
    private MultipartFile file;

    private IssueMediaService service;

    @BeforeEach
    void setUp() {
        service = new IssueMediaService(
                mediaRepository,
                contentRepository,
                eventRepository,
                issueRepository,
                workOrderRepository,
                storageService,
                currentUserService,
                duplicateDetectionService);
    }

    @Test
    void reportPhotoUploadRecalculatesDuplicateComparisons() {
        User reporter = new User();
        reporter.setId(12L);
        WaterIssue issue = new WaterIssue();
        issue.setReporter(reporter);
        when(issueRepository.findById(34L))
                .thenReturn(Optional.of(issue));
        when(currentUserService.getCurrentUser())
                .thenReturn(reporter);
        when(storageService.storeImage(file)).thenReturn(
                new ImageStorageService.StoredImage(
                        "report.png",
                        "image/png",
                        4L,
                        "hash",
                        new byte[] {1, 2, 3, 4}));
        when(mediaRepository.save(any(IssueMedia.class)))
                .thenAnswer(invocation -> {
                    IssueMedia media = invocation.getArgument(0);
                    media.setId(56L);
                    return media;
                });

        service.uploadReportImage(34L, file);

        verify(duplicateDetectionService)
                .findPossibleDuplicates(issue);
    }
}
