package com.digital.employment.dao.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.digital.employment.model.dto.department.DepartmentSummary;
import com.digital.employment.model.entity.Department;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

/**
 * 部门 Mapper
 */
@Mapper
public interface DepartmentMapper extends BaseMapper<Department> {

    @Select("""
            SELECT
                d.id,
                d.name,
                d.created_at,
                (SELECT COUNT(*) FROM department_members dm WHERE dm.department_id = d.id) AS member_count,
                (SELECT COUNT(*) FROM digital_employees de WHERE de.department_id = d.id) AS employee_count,
                (SELECT u.display_name
                   FROM department_members dm
                   JOIN users u ON u.id = dm.user_id
                  WHERE dm.department_id = d.id AND dm.role = 'admin'
                  ORDER BY dm.joined_at ASC, u.created_at ASC
                  LIMIT 1) AS admin_name,
                (SELECT u.email
                   FROM department_members dm
                   JOIN users u ON u.id = dm.user_id
                  WHERE dm.department_id = d.id AND dm.role = 'admin'
                  ORDER BY dm.joined_at ASC, u.created_at ASC
                  LIMIT 1) AS admin_email
            FROM departments d
            WHERE d.status = 'active'
            ORDER BY d.created_at ASC, d.name ASC
            """)
    List<DepartmentSummary> selectActiveSummaries();
}
