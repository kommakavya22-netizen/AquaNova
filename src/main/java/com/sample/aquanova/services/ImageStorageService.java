package com.sample.aquanova.services;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.sample.aquanova.exceptions.ResourceNotFoundException;

@Service
public class ImageStorageService {

    private final Path uploadDirectory;

    private static final long MAX_SIZE =
            10 * 1024 * 1024;

    public ImageStorageService(
            @Value("${aquanova.upload.dir:uploads}")
            String uploadDir) {

        this.uploadDirectory = Path.of(uploadDir)
                .toAbsolutePath()
                .normalize();
    }

    public StoredImage storeImage(MultipartFile file) {

        if (file == null || file.isEmpty()) {

            throw new IllegalArgumentException(
                    "Please select an image");
        }

        if (file.getSize() > MAX_SIZE) {

            throw new IllegalArgumentException(
                    "Image size cannot exceed 10 MB");
        }

        try {

            byte[] bytes = file.getBytes();

            String extension;
            String mediaType;

            try (ImageInputStream input =
                    ImageIO.createImageInputStream(
                        new ByteArrayInputStream(bytes))) {

                if (input == null) {

                    throw new IllegalArgumentException(
                            "Invalid image file");
                }

                var readers = ImageIO.getImageReaders(input);

                if (!readers.hasNext()) {

                    throw new IllegalArgumentException(
                            "Invalid image file");
                }

                ImageReader reader = readers.next();

                try {

                    reader.setInput(input);

                    String format = reader.getFormatName();

                    if ("JPEG".equalsIgnoreCase(format)) {

                        extension = ".jpg";
                        mediaType = "image/jpeg";

                    } else if ("PNG".equalsIgnoreCase(format)) {

                        extension = ".png";
                        mediaType = "image/png";

                    } else {

                        throw new IllegalArgumentException(
                                "Only JPG and PNG images are allowed");
                    }

                    long pixels = (long) reader.getWidth(0)
                            * reader.getHeight(0);

                    if (pixels > 25_000_000) {

                        throw new IllegalArgumentException(
                                "Image resolution is too large");
                    }

                    if (reader.read(0) == null) {

                        throw new IllegalArgumentException(
                                "Image could not be decoded");
                    }

                } finally {

                    reader.dispose();
                }
            }

            String fileName =
                    UUID.randomUUID() + extension;

            String imageHash = generateHash(bytes);

            return new StoredImage(
                    fileName,
                    mediaType,
                    (long) bytes.length,
                    imageHash,
                    bytes);

        } catch (IOException e) {

            throw new IllegalArgumentException(
                    "Unable to read or store image", e);
        }
    }

    public byte[] loadLegacyImage(String fileName) {

        try {

            Path path = uploadDirectory
                    .resolve(fileName)
                    .normalize();

            if (!path.startsWith(uploadDirectory)) {

                throw new IllegalArgumentException(
                        "Invalid file path");
            }

            if (!Files.isRegularFile(path)
                    || !Files.isReadable(path)) {

                throw new ResourceNotFoundException(
                        "Image not found");
            }

            return Files.readAllBytes(path);

        } catch (IOException e) {

            throw new ResourceNotFoundException(
                    "Image not found");
        }
    }

    private String generateHash(byte[] bytes) {

        try {

            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            return HexFormat.of()
                    .formatHex(digest.digest(bytes));

        } catch (NoSuchAlgorithmException e) {

            throw new IllegalStateException(
                    "Image hashing failed", e);
        }
    }

    public record StoredImage(
            String fileName,
            String mediaType,
            Long fileSize,
            String imageHash,
            byte[] content) {
    }
}