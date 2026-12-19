package com.sample.aquanova.services;

import java.security.MessageDigest;
import java.util.HexFormat;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.models.IssueMedia;
import com.sample.aquanova.models.IssueMediaContent;
import com.sample.aquanova.repo.IssueMediaContentRepository;
import com.sample.aquanova.repo.IssueMediaRepository;

@Service
public class LegacyMediaImportService {

    private final IssueMediaRepository mediaRepository;
    private final IssueMediaContentRepository contentRepository;
    private final ImageStorageService storageService;

    public LegacyMediaImportService(
            IssueMediaRepository mediaRepository,
            IssueMediaContentRepository contentRepository,
            ImageStorageService storageService) {
        this.mediaRepository = mediaRepository;
        this.contentRepository = contentRepository;
        this.storageService = storageService;
    }

    @Transactional
    public int importMissingMedia() {
        int imported = 0;
        for (IssueMedia media : mediaRepository.findAll()) {
            if (contentRepository.existsById(media.getId())) {
                continue;
            }
            if (media.getFilePath() == null
                    || media.getFilePath().isBlank()) {
                throw new IllegalStateException(
                        "Legacy media record " + media.getId()
                                + " has no file path");
            }

            byte[] content = storageService.loadLegacyImage(
                    media.getFilePath());
            if (media.getFileSize() != null
                    && media.getFileSize() != content.length) {
                throw new IllegalStateException(
                        "Legacy media size mismatch for record "
                                + media.getId());
            }
            verifyHash(media, content);
            contentRepository.save(
                    new IssueMediaContent(media, content));
            imported++;
        }
        return imported;
    }

    private void verifyHash(IssueMedia media, byte[] content) {
        if (media.getImageHash() == null
                || media.getImageHash().isBlank()) {
            return;
        }
        try {
            String actualHash = HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256")
                            .digest(content));
            if (!media.getImageHash().equalsIgnoreCase(actualHash)) {
                throw new IllegalStateException(
                        "Legacy media hash mismatch for record "
                                + media.getId());
            }
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException(
                    "SHA-256 is unavailable", e);
        }
    }
}
