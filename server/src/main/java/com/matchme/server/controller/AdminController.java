package com.matchme.server.controller;

import com.matchme.server.service.DataSeederService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:5173")
public class AdminController {
    
    @Autowired
    private DataSeederService dataSeederService;
    
    @PostMapping("/seed-users")
    public ResponseEntity<String> seedUsers(@RequestParam(defaultValue = "100") int count) {
        try {
            dataSeederService.seedUsers(count);
            return ResponseEntity.ok("Successfully seeded " + count + " users");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error seeding users: " + e.getMessage());
        }
    }
} 