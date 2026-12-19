package com.sample.aquanova.config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.sample.aquanova.security.JwtService;
import com.sample.aquanova.security.JwtAuthenticationFilter;
import com.sample.aquanova.security.CustomUserDetailsService;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;

    public SecurityConfig(
            JwtService jwtService,
            CustomUserDetailsService userDetailsService) {

        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration =
                new CorsConfiguration();

        configuration.setAllowedOrigins(List.of(
                "http://localhost:5173",
                "http://127.0.0.1:5173"));

        configuration.setAllowedMethods(List.of(
                "GET", "POST", "PUT",
                "PATCH", "DELETE", "OPTIONS"));

        configuration.setAllowedHeaders(List.of(
                "Authorization",
                "Content-Type",
                "Accept"));

        configuration.setExposedHeaders(List.of(
                "Content-Disposition"));

        configuration.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/**", configuration);

        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        JwtAuthenticationFilter jwtFilter =
                new JwtAuthenticationFilter(
                        jwtService, userDetailsService);

        http
            .csrf(csrf -> csrf.disable())

            .cors(cors -> cors.configurationSource(
                    corsConfigurationSource()))

            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS))

            .formLogin(form -> form.disable())

            .httpBasic(basic -> basic.disable())

            .exceptionHandling(exception -> exception

                .authenticationEntryPoint(
                    (request, response, authException) -> {

                        response.setStatus(401);

                        response.setContentType(
                                "application/json");

                        response.getWriter().write(
                            "{\"status\":401,"
                            + "\"error\":\"Unauthorized\","
                            + "\"message\":\"Valid JWT token required\"}");
                    })

                .accessDeniedHandler(
                    (request, response, accessDeniedException) -> {

                        response.setStatus(403);

                        response.setContentType(
                                "application/json");

                        response.getWriter().write(
                            "{\"status\":403,"
                            + "\"error\":\"Forbidden\","
                            + "\"message\":\"Access denied\"}");
                    })
            )

            .authorizeHttpRequests(auth -> auth

                // Browser preflight requests

                .requestMatchers(
                    HttpMethod.OPTIONS, "/**"
                ).permitAll()

                // Public authentication APIs

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/auth/register",
                    "/api/auth/login"
                ).permitAll()

                // Citizen APIs

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/issues",
                    "/api/media/report/*",
                    "/api/feedback/*"
                ).hasRole("REPORTER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/issues/my-reports",
                    "/api/dashboard/citizen",
                    "/api/feedback/my-feedback"
                ).hasRole("REPORTER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/geocoding/**"
                ).hasRole("REPORTER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/escalations/my"
                ).hasRole("REPORTER")

                // Coordinator APIs

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/issues",
                    "/api/issues/priority/**",
                    "/api/issues/*/duplicates",
                    "/api/issues/*/duplicate-comparisons",
                    "/api/dashboard/coordinator",
                    "/api/dashboard/technicians",
                    "/api/dashboard/pending-verifications",
                    "/api/feedback/all",
                    "/api/priority/**",
                    "/api/issues/map",
                    "/api/profiles/technicians",
                    "/api/dispatch/**",
                    "/api/escalations"
                ).hasRole("COORDINATOR")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/coordinator/overdue"
                ).hasRole("COORDINATOR")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/work-orders/*/extend-deadline"
                ).hasRole("COORDINATOR")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/profiles/technicians/*/employment"
                ).hasRole("COORDINATOR")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/profiles/me/employment"
                ).hasAnyRole("COORDINATOR", "TECHNICIAN")

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/work-orders/assign",
                    "/api/verification/**"
                ).hasRole("COORDINATOR")

                .requestMatchers(
                    "/api/duplicates/**"
                ).hasRole("COORDINATOR")

                // Technician APIs

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/dashboard/technician",
                    "/api/work-orders/my-assignments",
                    "/api/work-orders/*/deadline"
                ).hasRole("TECHNICIAN")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/profiles/technicians/me/dispatch"
                ).hasRole("TECHNICIAN")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/work-orders/*/start"
                ).hasRole("TECHNICIAN")

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/work-orders/*/submit-completion",
                    "/api/media/repair/*"
                ).hasRole("TECHNICIAN")

                // Authorized image access

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/media/issue/*",
                    "/api/media/view/*"
                ).hasAnyRole(
                    "REPORTER",
                    "COORDINATOR",
                    "TECHNICIAN")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/profiles/me",
                    "/api/notifications",
                    "/api/notifications/unread-count"
                ).hasAnyRole(
                    "REPORTER", "COORDINATOR", "TECHNICIAN")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/profiles/me"
                ).hasAnyRole(
                    "REPORTER", "COORDINATOR", "TECHNICIAN")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/notifications/*/read",
                    "/api/notifications/read-all"
                ).hasAnyRole(
                    "REPORTER", "COORDINATOR", "TECHNICIAN")

                // Individual issue access

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/issues/*"
                ).hasRole("COORDINATOR")

                // Block unauthorized endpoints

                .anyRequest().denyAll()
            )

            .addFilterBefore(
                jwtFilter,
                UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}