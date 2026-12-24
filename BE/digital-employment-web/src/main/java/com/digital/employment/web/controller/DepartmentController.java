package com.digital.employment.web.controller;

import com.digital.employment.common.result.Result;
import com.digital.employment.model.dto.department.CreateDepartmentRequest;
import com.digital.employment.model.dto.department.DepartmentSummary;
import com.digital.employment.service.DepartmentAdminService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/departments")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class DepartmentController {

    private final DepartmentAdminService departmentAdminService;

    public DepartmentController(DepartmentAdminService departmentAdminService) {
        this.departmentAdminService = departmentAdminService;
    }

    @GetMapping
    public Result<List<DepartmentSummary>> list() {
        return Result.success(departmentAdminService.listSummaries());
    }

    @PostMapping
    public Result<DepartmentSummary> create(@Valid @RequestBody CreateDepartmentRequest request) {
        return Result.success(departmentAdminService.createDepartmentWithAdmin(request));
    }
}
