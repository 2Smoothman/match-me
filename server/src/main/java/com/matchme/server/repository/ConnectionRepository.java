package com.matchme.server.repository;

import com.matchme.server.entity.Connection;
import com.matchme.server.entity.Connection.ConnectionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConnectionRepository extends JpaRepository<Connection, Long> {
    
    Optional<Connection> findByRequesterIdAndReceiverId(Long requesterId, Long receiverId);
    
    @Query("SELECT c FROM Connection c WHERE (c.requester.id = :userId OR c.receiver.id = :userId) " +
           "AND c.status = :status")
    List<Connection> findConnectionsByUserAndStatus(@Param("userId") Long userId, 
                                                   @Param("status") ConnectionStatus status);
    
    @Query("SELECT c FROM Connection c JOIN FETCH c.requester WHERE c.receiver.id = :userId AND c.status = 'PENDING'")
    List<Connection> findPendingConnectionRequests(@Param("userId") Long userId);
    
    @Query("SELECT c FROM Connection c WHERE (c.requester.id = :userId OR c.receiver.id = :userId) " +
           "AND c.status = 'ACCEPTED'")
    List<Connection> findAcceptedConnections(@Param("userId") Long userId);
    
    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END FROM Connection c " +
           "WHERE ((c.requester.id = :user1Id AND c.receiver.id = :user2Id) " +
           "OR (c.requester.id = :user2Id AND c.receiver.id = :user1Id)) " +
           "AND c.status = 'ACCEPTED'")
    boolean areUsersConnected(@Param("user1Id") Long user1Id, @Param("user2Id") Long user2Id);
    
    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END FROM Connection c " +
           "WHERE ((c.requester.id = :user1Id AND c.receiver.id = :user2Id) " +
           "OR (c.requester.id = :user2Id AND c.receiver.id = :user1Id))")
    boolean connectionExists(@Param("user1Id") Long user1Id, @Param("user2Id") Long user2Id);
} 