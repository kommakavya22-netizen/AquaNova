package com.aquanova.service;

import com.aquanova.dto.response.FileUploadResponse;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface FileStorageService {
    FileUploadResponse storeImage(MultipartFile file);
    Resource loadAsResource(String filename);
    String resolveContentType(String filename);
}
