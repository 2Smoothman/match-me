package com.matchme.server.config;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
public class RequestLoggingFilter implements Filter {

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;

        String method = httpRequest.getMethod();
        String uri = httpRequest.getRequestURI();
        String queryString = httpRequest.getQueryString();
        String fullUrl = queryString != null ? uri + "?" + queryString : uri;

        System.out.println("=== INCOMING REQUEST ===");
        System.out.println("Method: " + method);
        System.out.println("URI: " + fullUrl);
        System.out.println("Remote Address: " + httpRequest.getRemoteAddr());
        System.out.println("User-Agent: " + httpRequest.getHeader("User-Agent"));
        System.out.println(
                "Authorization: " + (httpRequest.getHeader("Authorization") != null ? "Present" : "Not Present"));
        System.out.println("=========================");

        chain.doFilter(request, response);

        System.out.println("=== RESPONSE ===");
        System.out.println("Status: " + httpResponse.getStatus());
        System.out.println("==================");
    }
}

