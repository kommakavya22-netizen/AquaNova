package com.aquanova.service.impl;

import com.aquanova.dto.request.CreateTechnicianRequest;
import com.aquanova.dto.request.UpdateTechnicianRequest;
import com.aquanova.dto.response.TechnicianResponse;
import com.aquanova.dto.response.WorkOrderResponse;
import com.aquanova.entity.TechnicianProfile;
import com.aquanova.entity.UserAccount;
import com.aquanova.enums.UserRole;
import com.aquanova.enums.WorkOrderStatus;
import com.aquanova.exception.DuplicateResourceException;
import com.aquanova.exception.ResourceNotFoundException;
import com.aquanova.repository.TechnicianProfileRepository;
import com.aquanova.repository.UserAccountRepository;
import com.aquanova.repository.WorkOrderRepository;
import com.aquanova.service.TechnicianManagementService;
import com.aquanova.util.DtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TechnicianManagementServiceImpl implements TechnicianManagementService {

    private final TechnicianProfileRepository technicianProfileRepository;
    private final UserAccountRepository userAccountRepository;
    private final WorkOrderRepository workOrderRepository;
    private final PasswordEncoder passwordEncoder;
    private final DtoMapper dtoMapper;

    @Override
    @Transactional
    public TechnicianResponse createTechnician(CreateTechnicianRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userAccountRepository.existsByEmailIgnoreCase(normalizedEmail)
                || technicianProfileRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with email '" + normalizedEmail + "' already exists.");
        }

        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        String userId = "usr-tech-" + suffix.toLowerCase();
        String techId = "tech-" + suffix.toLowerCase();
        Instant now = Instant.now();

        UserAccount user = UserAccount.builder()
                .id(userId)
                .fullName(request.getName().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(UserRole.TECHNICIAN)
                .phone(request.getPhone().trim())
                .area(request.getAssignedArea().trim())
                .title(request.getSpecialization().trim())
                .active(true)
                .createdAt(now)
                .updatedAt(now)
                .build();
        userAccountRepository.save(user);

        TechnicianProfile tech = TechnicianProfile.builder()
                .id(techId)
                .user(user)
                .name(request.getName().trim())
                .email(normalizedEmail)
                .phone(request.getPhone().trim())
                .assignedArea(request.getAssignedArea().trim())
                .specialization(request.getSpecialization().trim())
                .availabilityStatus(request.getAvailabilityStatus())
                .active(true)
                .maxConcurrentJobs(4)
                .createdAt(now)
                .updatedAt(now)
                .build();
        technicianProfileRepository.save(tech);

        return mapWithWorkload(tech);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TechnicianResponse> listTechnicians(String search, Boolean activeOnly) {
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        return technicianProfileRepository.searchTechnicians(normalizedSearch, activeOnly)
                .stream()
                .map(this::mapWithWorkload)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public TechnicianResponse getTechnicianById(String id) {
        TechnicianProfile tech = technicianProfileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Technician not found with ID: " + id));
        return mapWithWorkload(tech);
    }

    @Override
    @Transactional(readOnly = true)
    public TechnicianResponse getMyTechnicianProfile(String userId) {
        TechnicianProfile tech = technicianProfileRepository.findByUser_Id(userId)
                .orElseThrow(() -> new ResourceNotFoundException("No technician profile linked to current account."));
        return mapWithWorkload(tech);
    }

    @Override
    @Transactional
    public TechnicianResponse updateTechnician(String id, UpdateTechnicianRequest request) {
        TechnicianProfile tech = technicianProfileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Technician not found with ID: " + id));

        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (technicianProfileRepository.existsByEmailIgnoreCaseAndIdNot(normalizedEmail, id)) {
            throw new DuplicateResourceException("Another technician is already registered with email '" + normalizedEmail + "'.");
        }
        userAccountRepository.findByEmailIgnoreCase(normalizedEmail).ifPresent(existingUser -> {
            if (!existingUser.getId().equals(tech.getUser().getId())) {
                throw new DuplicateResourceException("Email '" + normalizedEmail + "' is already in use by another account.");
            }
        });

        boolean nextActive = request.getActive() != null ? request.getActive() : tech.isActive();

        tech.setName(request.getName().trim());
        tech.setEmail(normalizedEmail);
        tech.setPhone(request.getPhone().trim());
        tech.setAssignedArea(request.getAssignedArea().trim());
        tech.setSpecialization(request.getSpecialization().trim());
        tech.setAvailabilityStatus(request.getAvailabilityStatus());
        tech.setActive(nextActive);
        tech.setUpdatedAt(Instant.now());

        UserAccount user = tech.getUser();
        user.setFullName(request.getName().trim());
        user.setEmail(normalizedEmail);
        user.setPhone(request.getPhone().trim());
        user.setArea(request.getAssignedArea().trim());
        user.setTitle(request.getSpecialization().trim());
        user.setActive(nextActive);
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        }
        user.setUpdatedAt(Instant.now());

        userAccountRepository.save(user);
        technicianProfileRepository.save(tech);

        return mapWithWorkload(tech);
    }

    @Override
    @Transactional
    public TechnicianResponse toggleTechnicianActive(String id) {
        TechnicianProfile tech = technicianProfileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Technician not found with ID: " + id));

        boolean nextActive = !tech.isActive();
        tech.setActive(nextActive);
        tech.setUpdatedAt(Instant.now());

        UserAccount user = tech.getUser();
        user.setActive(nextActive);
        user.setUpdatedAt(Instant.now());

        userAccountRepository.save(user);
        technicianProfileRepository.save(tech);

        return mapWithWorkload(tech);
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkOrderResponse> getAssignedWorkOrders(String technicianId) {
        if (!technicianProfileRepository.existsById(technicianId)) {
            throw new ResourceNotFoundException("Technician not found with ID: " + technicianId);
        }
        return workOrderRepository.findByTechnicianIdOrderByAssignedAtDesc(technicianId)
                .stream()
                .map(dtoMapper::toWorkOrderResponse)
                .toList();
    }

    private TechnicianResponse mapWithWorkload(TechnicianProfile tech) {
        long assignedOrders = workOrderRepository.countByTechnicianId(tech.getId());
        long activeJobs = workOrderRepository.countByTechnicianIdAndStatusNot(tech.getId(), WorkOrderStatus.RESOLVED);
        long completedJobs = workOrderRepository.countByTechnicianIdAndStatus(tech.getId(), WorkOrderStatus.RESOLVED);
        return dtoMapper.toTechnicianResponse(tech, assignedOrders, activeJobs, completedJobs);
    }
}
