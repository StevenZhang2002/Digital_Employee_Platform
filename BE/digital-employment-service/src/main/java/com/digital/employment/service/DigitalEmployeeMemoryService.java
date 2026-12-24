package com.digital.employment.service;

import com.digital.employment.model.dto.memory.CreateMemoryRequest;
import com.digital.employment.model.dto.memory.MemoryRecord;

import java.util.List;
import java.util.UUID;

/**
 * 数字员工长期记忆。
 *
 * <p>所有方法都要求传入 departmentId，记忆只会在这个部门范围内查找和修改。</p>
 */
public interface DigitalEmployeeMemoryService {

    /**
     * 新增一条记忆。记忆内容一经写入不再修改，冲突时请使用 {@link #supersede}。
     */
    MemoryRecord create(UUID departmentId, UUID digitalEmployeeId, CreateMemoryRequest request);

    /**
     * 某个用户可见的启用中的记忆：该用户的记忆，以及该数字员工的通用记忆。
     * viewerUserId 为空时只返回通用记忆。
     */
    List<MemoryRecord> listVisible(UUID departmentId, UUID digitalEmployeeId, UUID viewerUserId);

    /**
     * 该数字员工全部启用中的记忆（包括所有用户的），供部门管理员查看。
     */
    List<MemoryRecord> listAll(UUID departmentId, UUID digitalEmployeeId);

    /**
     * 召回与问题最相关的若干条记忆，并更新它们的使用记录。
     *
     * <p>第一版没有向量检索，按“摘要/内容与问题的相关程度 + 新近程度 + 重要程度”排序。</p>
     *
     * @param limit 返回条数，范围 1-50，越界时取边界值
     */
    List<MemoryRecord> recall(
            UUID departmentId,
            UUID digitalEmployeeId,
            UUID viewerUserId,
            String query,
            int limit);

    /**
     * 归档一条记忆，归档后不再参与召回。
     */
    MemoryRecord archive(UUID departmentId, UUID memoryId);

    /**
     * 用一条新记忆取代旧记忆：插入新记忆，旧记忆归档并记录被哪条取代。
     */
    MemoryRecord supersede(UUID departmentId, UUID memoryId, CreateMemoryRequest replacement);
}
