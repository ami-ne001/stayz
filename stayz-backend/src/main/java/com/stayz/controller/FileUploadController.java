package com.stayz.controller;

import com.stayz.service.PhotoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/photos")
@RequiredArgsConstructor
@CrossOrigin
public class FileUploadController {

    private final PhotoService photoService;

    @PostMapping("/upload")
    public ResponseEntity<Map<String, String>> upload(@RequestParam("file") MultipartFile file) {
        String url = photoService.saveFile(file);
        return ResponseEntity.ok(Map.of("url", url));
    }
}
