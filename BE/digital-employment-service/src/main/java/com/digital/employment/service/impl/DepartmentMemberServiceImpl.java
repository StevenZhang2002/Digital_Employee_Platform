package com.digital.employment.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.digital.employment.dao.mapper.DepartmentMemberMapper;
import com.digital.employment.model.entity.DepartmentMember;
import com.digital.employment.service.DepartmentMemberService;
import org.springframework.stereotype.Service;

/**
 * 部门成员 Service 实现
 */
@Service
public class DepartmentMemberServiceImpl extends ServiceImpl<DepartmentMemberMapper, DepartmentMember>
        implements DepartmentMemberService {
}
