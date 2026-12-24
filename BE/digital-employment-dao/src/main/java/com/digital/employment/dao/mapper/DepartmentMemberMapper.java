package com.digital.employment.dao.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.digital.employment.model.entity.DepartmentMember;
import org.apache.ibatis.annotations.Mapper;

/**
 * 部门成员 Mapper
 */
@Mapper
public interface DepartmentMemberMapper extends BaseMapper<DepartmentMember> {
}
