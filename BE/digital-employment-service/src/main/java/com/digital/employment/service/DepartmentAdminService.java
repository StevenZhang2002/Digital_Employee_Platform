package com.digital.employment.service;

import com.digital.employment.model.dto.department.CreateDepartmentRequest;
import com.digital.employment.model.dto.department.DepartmentSummary;

import java.util.List;

/**
 * 超级管理员部门选择页和“新建部门 +”流程。
 */
public interface DepartmentAdminService {

    List<DepartmentSummary> listSummaries();

    DepartmentSummary createDepartmentWithAdmin(CreateDepartmentRequest request);
}
