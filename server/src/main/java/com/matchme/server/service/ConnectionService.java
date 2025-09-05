package com.matchme.server.service;

import com.matchme.server.dto.ConnectionResponse;
import com.matchme.server.entity.Connection;
import com.matchme.server.entity.Connection.ConnectionStatus;
import com.matchme.server.entity.User;
import com.matchme.server.repository.ConnectionRepository;
import com.matchme.server.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ConnectionService {

    @Autowired
    private ConnectionRepository connectionRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserService userService;

    @Autowired
    private NotificationService notificationService;

    public List<Long> getConnections() {
        User currentUser = userService.getCurrentUser();
        List<Connection> connections = connectionRepository.findAcceptedConnections(currentUser.getId());

        return connections.stream()
                .map(connection -> {
                    // Return the other user's ID
                    if (connection.getRequester().getId().equals(currentUser.getId())) {
                        return connection.getReceiver().getId();
                    } else {
                        return connection.getRequester().getId();
                    }
                })
                .collect(Collectors.toList());
    }

    public void requestConnection(Long targetUserId) {
        User currentUser = userService.getCurrentUser();
        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new RuntimeException("Target user not found"));

        // Check if connection already exists
        if (connectionRepository.connectionExists(currentUser.getId(), targetUserId)) {
            throw new RuntimeException("Connection already exists");
        }

        Connection connection = new Connection();
        connection.setRequester(currentUser);
        connection.setReceiver(targetUser);
        connection.setStatus(ConnectionStatus.PENDING);

        connection = connectionRepository.save(connection);

        // Create notification for the receiver
        notificationService.createConnectionRequestNotification(targetUserId, currentUser.getId(), connection.getId());
    }

    public void acceptConnection(Long connectionId) {
        User currentUser = userService.getCurrentUser();
        Connection connection = connectionRepository.findById(connectionId)
                .orElseThrow(() -> new RuntimeException("Connection not found"));

        // Verify the current user is the receiver
        if (!connection.getReceiver().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Unauthorized to accept this connection");
        }

        connection.setStatus(ConnectionStatus.ACCEPTED);
        connectionRepository.save(connection);

        // Create notification for the requester
        notificationService.createConnectionAcceptedNotification(connection.getRequester().getId(), currentUser.getId(),
                connectionId);
    }

    public void dismissConnection(Long connectionId) {
        User currentUser = userService.getCurrentUser();
        Connection connection = connectionRepository.findById(connectionId)
                .orElseThrow(() -> new RuntimeException("Connection not found"));

        // Verify the current user is the receiver
        if (!connection.getReceiver().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Unauthorized to dismiss this connection");
        }

        connection.setStatus(ConnectionStatus.DISMISSED);
        connectionRepository.save(connection);

        // Create notification for the requester
        notificationService.createConnectionDismissedNotification(connection.getRequester().getId(),
                currentUser.getId(), connectionId);
    }

    public void disconnectUser(Long targetUserId) {
        User currentUser = userService.getCurrentUser();

        Optional<Connection> connection = connectionRepository.findByRequesterIdAndReceiverId(
                currentUser.getId(), targetUserId);

        if (connection.isEmpty()) {
            connection = connectionRepository.findByRequesterIdAndReceiverId(
                    targetUserId, currentUser.getId());
        }

        if (connection.isPresent()) {
            connectionRepository.delete(connection.get());
        } else {
            throw new RuntimeException("Connection not found");
        }
    }

    public List<ConnectionResponse> getPendingRequests() {
        User currentUser = userService.getCurrentUser();
        List<Connection> connections = connectionRepository.findPendingConnectionRequests(currentUser.getId());
        return connections.stream()
                .map(ConnectionResponse::fromConnection)
                .collect(Collectors.toList());
    }

    public boolean areUsersConnected(Long user1Id, Long user2Id) {
        return connectionRepository.areUsersConnected(user1Id, user2Id);
    }
}