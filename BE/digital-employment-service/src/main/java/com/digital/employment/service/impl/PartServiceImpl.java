package com.digital.employment.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.digital.employment.dao.mapper.PartMapper;
import com.digital.employment.model.entity.Part;
import com.digital.employment.service.PartService;
import org.springframework.stereotype.Service;

/**
 * 消息部件 Service 实现
 */
@Service
public class PartServiceImpl extends ServiceImpl<PartMapper, Part>
        implements PartService {
}
