package com.digital.employment.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.digital.employment.dao.mapper.SessionMapper;
import com.digital.employment.model.entity.Session;
import com.digital.employment.service.SessionService;
import org.springframework.stereotype.Service;

/**
 * 会话 Service 实现
 */
@Service
public class SessionServiceImpl extends ServiceImpl<SessionMapper, Session>
        implements SessionService {
}
