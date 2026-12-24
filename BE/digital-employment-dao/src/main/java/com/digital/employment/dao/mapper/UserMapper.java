package com.digital.employment.dao.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.digital.employment.model.entity.User;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

/**
 * 用户 Mapper
 */
@Mapper
public interface UserMapper extends BaseMapper<User> {

    @Select("""
            SELECT id, username, email, password_hash, display_name, avatar_url, status,
                   is_super_admin AS super_admin, last_login_at, created_at, updated_at
            FROM users
            WHERE lower(email) = lower(#{email})
            LIMIT 1
            """)
    User selectByEmailIgnoreCase(@Param("email") String email);
}
