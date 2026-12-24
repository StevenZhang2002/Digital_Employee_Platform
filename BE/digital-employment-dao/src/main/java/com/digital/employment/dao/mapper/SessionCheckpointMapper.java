package com.digital.employment.dao.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.digital.employment.model.entity.SessionCheckpoint;
import org.apache.ibatis.annotations.Mapper;

/**
 * 会话检查点 Mapper
 */
@Mapper
public interface SessionCheckpointMapper extends BaseMapper<SessionCheckpoint> {
}
