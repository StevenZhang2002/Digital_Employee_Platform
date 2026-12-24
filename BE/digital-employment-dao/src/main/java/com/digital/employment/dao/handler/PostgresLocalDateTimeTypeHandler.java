package com.digital.employment.dao.handler;

import org.apache.ibatis.type.BaseTypeHandler;
import org.apache.ibatis.type.JdbcType;

import java.sql.CallableStatement;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;

/**
 * 当前数据库的日期列都是 TIMESTAMPTZ，而实体使用 LocalDateTime。
 * PgJDBC 42.7 不允许直接把 TIMESTAMPTZ 读成 LocalDateTime，这里显式做时区转换。
 */
public class PostgresLocalDateTimeTypeHandler extends BaseTypeHandler<LocalDateTime> {

    @Override
    public void setNonNullParameter(
            PreparedStatement preparedStatement,
            int index,
            LocalDateTime parameter,
            JdbcType jdbcType
    ) throws SQLException {
        preparedStatement.setObject(
                index,
                parameter.atZone(ZoneId.systemDefault()).toOffsetDateTime()
        );
    }

    @Override
    public LocalDateTime getNullableResult(ResultSet resultSet, String columnName) throws SQLException {
        return toLocalDateTime(resultSet.getObject(columnName, OffsetDateTime.class));
    }

    @Override
    public LocalDateTime getNullableResult(ResultSet resultSet, int columnIndex) throws SQLException {
        return toLocalDateTime(resultSet.getObject(columnIndex, OffsetDateTime.class));
    }

    @Override
    public LocalDateTime getNullableResult(CallableStatement statement, int columnIndex) throws SQLException {
        return toLocalDateTime(statement.getObject(columnIndex, OffsetDateTime.class));
    }

    private LocalDateTime toLocalDateTime(OffsetDateTime value) {
        return value == null ? null : value.atZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();
    }
}
