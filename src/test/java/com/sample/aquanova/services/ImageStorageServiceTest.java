package com.sample.aquanova.services;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

class ImageStorageServiceTest {

    @Test
    void validatesImageAndReturnsBytesWithoutWritingToDisk(
            @TempDir Path tempDirectory) throws Exception {
        BufferedImage image = new BufferedImage(
                4, 4, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(image, "png", output));
        byte[] imageBytes = output.toByteArray();

        Path legacyDirectory = tempDirectory.resolve("uploads");
        ImageStorageService storage = new ImageStorageService(
                legacyDirectory.toString());

        ImageStorageService.StoredImage stored = storage.storeImage(
                new MockMultipartFile(
                        "file", "report.png", "image/png", imageBytes));

        assertEquals("image/png", stored.mediaType());
        assertEquals(imageBytes.length, stored.fileSize());
        assertEquals(64, stored.imageHash().length());
        assertArrayEquals(imageBytes, stored.content());
        assertFalse(Files.exists(legacyDirectory));
    }
}
