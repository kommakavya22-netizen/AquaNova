package com.sample.aquanova.services;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;

import javax.imageio.ImageIO;

import org.springframework.stereotype.Service;

import com.sample.aquanova.exceptions.ResourceNotFoundException;
import com.sample.aquanova.models.IssueMedia;
import com.sample.aquanova.repo.IssueMediaContentRepository;

@Service
public class ImageSimilarityService {

    private final IssueMediaContentRepository contentRepository;
    private final ImageStorageService storageService;

    public ImageSimilarityService(
            IssueMediaContentRepository contentRepository,
            ImageStorageService storageService) {
        this.contentRepository = contentRepository;
        this.storageService = storageService;
    }

    public double compareImages(IssueMedia first, IssueMedia second) {
        long firstHash = generateHash(readContent(first));
        long secondHash = generateHash(readContent(second));
        int difference = Long.bitCount(firstHash ^ secondHash);
        return (64.0 - difference) / 64.0 * 100.0;
    }

    private byte[] readContent(IssueMedia media) {
        return contentRepository.findById(media.getId())
                .map(content -> content.getContent())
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

    private long generateHash(byte[] content) {
        try (ByteArrayInputStream input = new ByteArrayInputStream(content)) {
            BufferedImage original = ImageIO.read(input);
            if (original == null) {
                throw new IllegalArgumentException("Invalid image");
            }

            BufferedImage resized = new BufferedImage(
                    9, 8, BufferedImage.TYPE_BYTE_GRAY);
            Graphics2D graphics = resized.createGraphics();
            try {
                graphics.setRenderingHint(
                        RenderingHints.KEY_INTERPOLATION,
                        RenderingHints.VALUE_INTERPOLATION_BILINEAR);
                graphics.drawImage(original, 0, 0, 9, 8, null);
            } finally {
                graphics.dispose();
            }

            long hash = 0L;
            for (int y = 0; y < 8; y++) {
                for (int x = 0; x < 8; x++) {
                    int left = resized.getRaster().getSample(x, y, 0);
                    int right = resized.getRaster().getSample(x + 1, y, 0);
                    hash <<= 1;
                    if (left > right) {
                        hash |= 1L;
                    }
                }
            }
            return hash;
        } catch (IOException e) {
            throw new IllegalArgumentException("Unable to process image", e);
        }
    }
}
