package com.matchme.server.controller;

import com.matchme.server.dto.ConnectionResponse;
import com.matchme.server.service.ConnectionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class ConnectionController {
    
    @Autowired
    private ConnectionService connectionService;
    
    @GetMapping("/connections")
    public ResponseEntity<List<Long>> getConnections() {
        try {
            List<Long> connections = connectionService.getConnections();
            return ResponseEntity.ok(connections);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @PostMapping("/connections/request/{userId}")
    public ResponseEntity<Void> requestConnection(@PathVariable Long userId) {
        try {
            connectionService.requestConnection(userId);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @PostMapping("/connections/{connectionId}/accept")
    public ResponseEntity<Void> acceptConnection(@PathVariable Long connectionId) {
        try {
            connectionService.acceptConnection(connectionId);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @PostMapping("/connections/{connectionId}/dismiss")
    public ResponseEntity<Void> dismissConnection(@PathVariable Long connectionId) {
        try {
            connectionService.dismissConnection(connectionId);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @DeleteMapping("/connections/{userId}")
    public ResponseEntity<Void> disconnectUser(@PathVariable Long userId) {
        try {
            connectionService.disconnectUser(userId);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @GetMapping("/connections/requests")
    public ResponseEntity<List<ConnectionResponse>> getPendingRequests() {
        try {
            List<ConnectionResponse> requests = connectionService.getPendingRequests();
            return ResponseEntity.ok(requests);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
} 