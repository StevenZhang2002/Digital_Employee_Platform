package com.digital.employment.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.digital.employment.dao.mapper.DigitalEmployeeMapper;
import com.digital.employment.model.entity.DigitalEmployee;
import com.digital.employment.service.DigitalEmployeeService;
import org.springframework.stereotype.Service;

/**
 * 数字员工 Service 实现
 */
@Service
public class DigitalEmployeeServiceImpl extends ServiceImpl<DigitalEmployeeMapper, DigitalEmployee>
        implements DigitalEmployeeService {
}
