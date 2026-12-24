package com.digital.employment.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.digital.employment.dao.mapper.MessageMapper;
import com.digital.employment.model.entity.Message;
import com.digital.employment.service.MessageService;
import org.springframework.stereotype.Service;

/**
 * 消息 Service 实现
 */
@Service
public class MessageServiceImpl extends ServiceImpl<MessageMapper, Message>
        implements MessageService {
}
