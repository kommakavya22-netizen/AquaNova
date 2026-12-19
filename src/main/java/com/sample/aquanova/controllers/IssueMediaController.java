package com.sample.aquanova.controllers;

import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.sample.aquanova.dto.IssueMediaResponse;
import com.sample.aquanova.models.IssueMedia;
import com.sample.aquanova.services.IssueMediaService;

@RestController
@RequestMapping("/api/media")
@CrossOrigin(origins = "*")
public class IssueMediaController {

    private final IssueMediaService mediaService;

    public IssueMediaController(IssueMediaService mediaService) {
        this.mediaService = mediaService;
    }

    @PostMapping(
        value = "/report/{issueId}",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<IssueMediaResponse> uploadReportImage(
            @PathVariable Long issueId,
            @RequestParam("file") MultipartFile file) {
        IssueMedia media = mediaService.uploadReportImage(issueId, file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(IssueMediaResponse.from(media));
    }

    @PostMapping(
        value = "/repair/{workOrderId}",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<IssueMediaResponse> uploadRepairImage(
            @PathVariable Long workOrderId,
            @RequestParam("evidenceType") String evidenceType,
            @RequestParam("file") MultipartFile file) {
        IssueMedia media = mediaService.uploadRepairImage(
                workOrderId, evidenceType, file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(IssueMediaResponse.from(media));
    }

    @GetMapping("/issue/{issueId}")
    public ResponseEntity<List<IssueMediaResponse>> getIssueImages(
            @PathVariable Long issueId) {
        return ResponseEntity.ok(mediaService.getIssueImages(issueId)
                .stream()
                .map(IssueMediaResponse::from)
                .toList());
    }

    @GetMapping("/view/{mediaId}")
    public ResponseEntity<byte[]> viewImage(
            @PathVariable Long mediaId) {
        IssueMedia media = mediaService.getMedia(mediaId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(media.getMediaType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"" + media.getFileName() + "\"")
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(mediaService.readContent(media));
    }
}
