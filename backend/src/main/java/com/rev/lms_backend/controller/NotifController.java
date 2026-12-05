package com.rev.lms_backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.rev.lms_backend.dto.CreateNotifRequest;
import com.rev.lms_backend.dto.NotificationResponse;
import com.rev.lms_backend.dto.SentNotifResponse;
import com.rev.lms_backend.dto.UnreadCountResponse;
import com.rev.lms_backend.service.NotifService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("api/notifications")
public class NotifController {
    private final NotifService notifService;
    //user info currentUser;

    public NotifController(NotifService notifService /*user info */){
        this.notifService = notifService;
        //this.currentUser = currentUser;
    }

    @GetMapping
    public List<NotificationResponse> inbox(){
        //TODO: return currentUser inbox
        return null;
    }

    @GetMapping("/unread-count")
    public UnreadCountResponse unreadCount(){
        //TODO: return new UnreadCountResponse from currentUser
        return null;    
    }

    @PatchMapping("/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(@PathVariable Integer id){
        //TODO: mark currentUser read notifications
    }

    @PatchMapping("/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllRead(){
        //TODO: mark all currentUser notifications as read
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SentNotifResponse create(@Valid @RequestBody CreateNotifRequest request){
        //TODO: create notification from currentUser
        return null;
    }

    @GetMapping("/sent")
    public List<SentNotifResponse> sent(){
        //TODO: send notification from currentUser
        return null;
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Integer id){
        //TODO: delete notification from currentUser
    }

}
