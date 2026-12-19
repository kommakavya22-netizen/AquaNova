package com.aquanova.service.impl;

import com.aquanova.dto.response.FileUploadResponse;
import com.aquanova.exception.BusinessValidationException;
import com.aquanova.exception.ResourceNotFoundException;
import com.aquanova.service.FileStorageService;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageServiceImpl implements FileStorageService {

    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024L * 1024L;
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );
    private static final Map<String, String> EXTENSIONS = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp"
    );

    @Value("${aquanova.storage.upload-dir:./uploads}")
    private String uploadDirConfig;

    private Path uploadRoot;

    @PostConstruct
    void init() throws IOException {
        this.uploadRoot = Paths.get(uploadDirConfig).toAbsolutePath().normalize();
        Files.createDirectories(this.uploadRoot);
    }

    @Override
    public FileUploadResponse storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessValidationException("Uploaded image file cannot be empty.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new BusinessValidationException("Unsupported file type. Upload JPG, PNG, or WebP photograph.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new BusinessValidationException("Image size exceeds 5 MB limit.");
        }

        String extension = EXTENSIONS.get(contentType.toLowerCase());
        String storedFileName = UUID.randomUUID() + extension;
        Path targetPath = uploadRoot.resolve(storedFileName).normalize();

        if (!targetPath.startsWith(uploadRoot)) {
            throw new BusinessValidationException("Invalid storage destination.");
        }

        try (InputStream in = file.getInputStream()) {
            Files.copy(in, targetPath, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store uploaded photograph.", ex);
        }

        return FileUploadResponse.builder()
                .fileName(storedFileName)
                .url("/api/v1/files/" + storedFileName)
                .contentType(contentType)
                .sizeBytes(file.getSize())
                .build();
    }

    @Override
    public Resource loadAsResource(String filename) {
        if (filename == null || filename.isBlank() || filename.contains("..")) {
            throw new ResourceNotFoundException("File not found.");
        }
        Path filePath = uploadRoot.resolve(filename).normalize();
        if (!filePath.startsWith(uploadRoot) || !Files.exists(filePath)) {
            throw new ResourceNotFoundException("Requested photograph was not found: " + filename);
        }
        try {
            return new UrlResource(filePath.toUri());
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("Requested photograph was not found: " + filename);
        }
    }

    @Override
    public String resolveContentType(String filename) {
        String lower = filename.toLowerCase();
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }
}
