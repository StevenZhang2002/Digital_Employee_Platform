package com.digital.employment.dao.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.digital.employment.model.entity.DigitalEmployee;
import org.apache.ibatis.annotations.Mapper;

/**
 * 数字员工 Mapper
 */
@Mapper
public interface DigitalEmployeeMapper extends BaseMapper<DigitalEmployee> {
}
