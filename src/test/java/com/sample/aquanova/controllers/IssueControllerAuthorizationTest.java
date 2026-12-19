package com.sample.aquanova.controllers;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verifyNoInteractions;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import com.sample.aquanova.security.CurrentUserService;
import com.sample.aquanova.services.DuplicateDetectionService;
import com.sample.aquanova.services.IssueService;

@ExtendWith(MockitoExtension.class)
class IssueControllerAuthorizationTest {

    @Mock
    private IssueService issueService;

    @Mock
    private DuplicateDetectionService duplicateDetectionService;

    @Mock
    private CurrentUserService currentUserService;

    private IssueController controller;

    @BeforeEach
    void setUp() {
        controller = new IssueController(
                issueService,
                duplicateDetectionService,
                currentUserService);
    }

    @Test
    void duplicateQueryRejectsNonCoordinatorBeforeLoadingIssue() {
        doThrow(new AccessDeniedException("Coordinator role required"))
                .when(currentUserService).requireRole("COORDINATOR");

        assertThrows(
                AccessDeniedException.class,
                () -> controller.getDuplicates(1L));

        verifyNoInteractions(issueService, duplicateDetectionService);
    }
}
