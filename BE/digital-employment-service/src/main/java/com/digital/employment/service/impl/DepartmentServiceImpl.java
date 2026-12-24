package com.digital.employment.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.digital.employment.dao.mapper.DepartmentMapper;
import com.digital.employment.model.entity.Department;
import com.digital.employment.service.DepartmentService;
import org.springframework.stereotype.Service;

/**
 * 部门 Service 实现
 */
@Service
public class DepartmentServiceImpl extends ServiceImpl<DepartmentMapper, Department>
        implements DepartmentService {
}
