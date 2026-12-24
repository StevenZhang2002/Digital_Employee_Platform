package com.digital.employment.dao.config;

import com.baomidou.mybatisplus.annotation.DbType;
import com.baomidou.mybatisplus.extension.plugins.MybatisPlusInterceptor;
import com.baomidou.mybatisplus.extension.plugins.inner.PaginationInnerInterceptor;
import com.baomidou.mybatisplus.autoconfigure.ConfigurationCustomizer;
import com.digital.employment.dao.handler.PostgresLocalDateTimeTypeHandler;
import com.digital.employment.dao.handler.UUIDTypeHandler;
import org.mybatis.spring.annotation.MapperScan;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.UUID;
import java.time.LocalDateTime;

/**
 * MyBatis-Plus 配置类
 */
@Configuration
@MapperScan("com.digital.employment.dao.mapper")
public class MybatisPlusConfig {

    /**
     * 分页插件
     */
    @Bean
    public MybatisPlusInterceptor mybatisPlusInterceptor() {
        MybatisPlusInterceptor interceptor = new MybatisPlusInterceptor();
        interceptor.addInnerInterceptor(new PaginationInnerInterceptor(DbType.POSTGRE_SQL));
        return interceptor;
    }

    /**
     * 注册 UUID 的 TypeHandler（MyBatis 默认不提供），供 autoResultMap 实体使用。
     */
    @Bean
    public ConfigurationCustomizer postgresTypeHandlers() {
        return configuration -> {
            configuration.getTypeHandlerRegistry().register(UUID.class, new UUIDTypeHandler());
            configuration.getTypeHandlerRegistry()
                    .register(LocalDateTime.class, new PostgresLocalDateTimeTypeHandler());
        };
    }
}
