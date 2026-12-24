package com.digital.employment.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.digital.employment.dao.mapper.SessionCheckpointMapper;
import com.digital.employment.model.entity.SessionCheckpoint;
import com.digital.employment.service.SessionCheckpointService;
import org.springframework.stereotype.Service;

/**
 * 会话检查点 Service 实现
 */
@Service
public class SessionCheckpointServiceImpl extends ServiceImpl<SessionCheckpointMapper, SessionCheckpoint>
        implements SessionCheckpointService {
}
