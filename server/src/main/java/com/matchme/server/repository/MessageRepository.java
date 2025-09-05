package com.matchme.server.repository;

import com.matchme.server.entity.Message;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

       Page<Message> findByChatIdOrderByCreatedAtDesc(Long chatId, Pageable pageable);

       Page<Message> findByChatIdOrderByCreatedAtAsc(Long chatId, Pageable pageable);

       @Query("SELECT COUNT(m) FROM Message m WHERE m.chat.id = :chatId " +
                     "AND m.sender.id != :userId AND m.isRead = false")
       long countUnreadMessages(@Param("chatId") Long chatId, @Param("userId") Long userId);

       @Query("SELECT m FROM Message m WHERE m.chat.id = :chatId " +
                     "AND m.sender.id != :userId AND m.isRead = false")
       List<Message> findUnreadMessages(@Param("chatId") Long chatId, @Param("userId") Long userId);
}