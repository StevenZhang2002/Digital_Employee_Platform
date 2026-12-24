package com.digital.employment.dao.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.digital.employment.model.entity.AuthSession;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.UUID;

/**
 * 登录会话 Mapper
 */
@Mapper
public interface AuthSessionMapper extends BaseMapper<AuthSession> {

    @Select("""
            SELECT * FROM auth_sessions
            WHERE token_hash = #{tokenHash}
              AND revoked_at IS NULL
              AND expires_at > now()
            LIMIT 1
            """)
    AuthSession findActiveByTokenHash(@Param("tokenHash") String tokenHash);

    @Update("UPDATE auth_sessions SET revoked_at = now() WHERE id = #{id} AND revoked_at IS NULL")
    int revokeById(@Param("id") UUID id);
}
