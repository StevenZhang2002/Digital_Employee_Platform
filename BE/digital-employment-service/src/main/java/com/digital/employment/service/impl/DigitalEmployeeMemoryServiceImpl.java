package com.digital.employment.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.digital.employment.common.exception.BusinessException;
import com.digital.employment.dao.mapper.DigitalEmployeeMapper;
import com.digital.employment.dao.mapper.DigitalEmployeeMemoryMapper;
import com.digital.employment.dao.mapper.MessageMapper;
import com.digital.employment.dao.mapper.SessionMapper;
import com.digital.employment.model.dto.memory.CreateMemoryRequest;
import com.digital.employment.model.dto.memory.MemoryRecord;
import com.digital.employment.model.entity.DigitalEmployee;
import com.digital.employment.model.entity.DigitalEmployeeMemory;
import com.digital.employment.model.entity.Message;
import com.digital.employment.model.entity.Session;
import com.digital.employment.model.enums.MemoryStatus;
import com.digital.employment.model.enums.MemoryType;
import com.digital.employment.service.DigitalEmployeeMemoryService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class DigitalEmployeeMemoryServiceImpl implements DigitalEmployeeMemoryService {

    private static final int DEFAULT_IMPORTANCE = 3;
    private static final int MIN_IMPORTANCE = 1;
    private static final int MAX_IMPORTANCE = 5;
    private static final int DEFAULT_RECALL_LIMIT = 8;
    private static final int MAX_RECALL_LIMIT = 50;

    /** 新近程度的半衰期（天）：超过这个天数，新近程度减半 */
    private static final double RECENCY_HALF_LIFE_DAYS = 30.0;
    private static final double RELEVANCE_WEIGHT = 0.5;
    private static final double RECENCY_WEIGHT = 0.3;
    private static final double IMPORTANCE_WEIGHT = 0.2;

    private final DigitalEmployeeMemoryMapper memoryMapper;
    private final DigitalEmployeeMapper digitalEmployeeMapper;
    private final SessionMapper sessionMapper;
    private final MessageMapper messageMapper;

    public DigitalEmployeeMemoryServiceImpl(
            DigitalEmployeeMemoryMapper memoryMapper,
            DigitalEmployeeMapper digitalEmployeeMapper,
            SessionMapper sessionMapper,
            MessageMapper messageMapper
    ) {
        this.memoryMapper = memoryMapper;
        this.digitalEmployeeMapper = digitalEmployeeMapper;
        this.sessionMapper = sessionMapper;
        this.messageMapper = messageMapper;
    }

    @Override
    @Transactional
    public MemoryRecord create(
            UUID departmentId,
            UUID digitalEmployeeId,
            CreateMemoryRequest request
    ) {
        requireEmployeeInDepartment(departmentId, digitalEmployeeId);
        DigitalEmployeeMemory memory = buildMemory(departmentId, digitalEmployeeId, request);
        memoryMapper.insert(memory);
        return toRecord(memory);
    }

    @Override
    @Transactional(readOnly = true)
    public List<MemoryRecord> listVisible(
            UUID departmentId,
            UUID digitalEmployeeId,
            UUID viewerUserId
    ) {
        return memoryMapper.selectList(visibleQuery(departmentId, digitalEmployeeId, viewerUserId))
                .stream()
                .map(DigitalEmployeeMemoryServiceImpl::toRecord)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MemoryRecord> listAll(UUID departmentId, UUID digitalEmployeeId) {
        return memoryMapper.selectList(activeQuery(departmentId, digitalEmployeeId))
                .stream()
                .map(DigitalEmployeeMemoryServiceImpl::toRecord)
                .toList();
    }

    @Override
    @Transactional
    public List<MemoryRecord> recall(
            UUID departmentId,
            UUID digitalEmployeeId,
            UUID viewerUserId,
            String query,
            int limit
    ) {
        int size = Math.max(1, Math.min(limit <= 0 ? DEFAULT_RECALL_LIMIT : limit, MAX_RECALL_LIMIT));
        List<String> tokens = tokenize(query);
        LocalDateTime now = LocalDateTime.now();

        List<DigitalEmployeeMemory> candidates =
                memoryMapper.selectList(visibleQuery(departmentId, digitalEmployeeId, viewerUserId));

        record Scored(DigitalEmployeeMemory memory, double score) {
        }

        List<Scored> scored = new ArrayList<>(candidates.size());
        for (DigitalEmployeeMemory memory : candidates) {
            double relevance = relevance(memory, tokens);
            double recency = recency(memory.getCreatedAt(), now);
            double importance = memory.getImportance() == null
                    ? DEFAULT_IMPORTANCE / (double) MAX_IMPORTANCE
                    : memory.getImportance() / (double) MAX_IMPORTANCE;
            double score = RELEVANCE_WEIGHT * relevance
                    + RECENCY_WEIGHT * recency
                    + IMPORTANCE_WEIGHT * importance;
            scored.add(new Scored(memory, score));
        }

        scored.sort(Comparator.comparingDouble(Scored::score).reversed());
        List<DigitalEmployeeMemory> picked = scored.stream()
                .limit(size)
                .map(Scored::memory)
                .toList();

        for (DigitalEmployeeMemory memory : picked) {
            int count = memory.getRecallCount() == null ? 0 : memory.getRecallCount();
            memoryMapper.update(null, new LambdaUpdateWrapper<DigitalEmployeeMemory>()
                    .eq(DigitalEmployeeMemory::getId, memory.getId())
                    .set(DigitalEmployeeMemory::getLastRecalledAt, now)
                    .set(DigitalEmployeeMemory::getRecallCount, count + 1));
            memory.setLastRecalledAt(now);
            memory.setRecallCount(count + 1);
        }
        return picked.stream().map(DigitalEmployeeMemoryServiceImpl::toRecord).toList();
    }

    @Override
    @Transactional
    public MemoryRecord archive(UUID departmentId, UUID memoryId) {
        DigitalEmployeeMemory memory = requireOwnedMemory(departmentId, memoryId);
        if (!MemoryStatus.ACTIVE.value().equals(memory.getStatus())) {
            return toRecord(memory);
        }
        LocalDateTime now = LocalDateTime.now();
        memoryMapper.update(null, new LambdaUpdateWrapper<DigitalEmployeeMemory>()
                .eq(DigitalEmployeeMemory::getId, memoryId)
                .set(DigitalEmployeeMemory::getStatus, MemoryStatus.ARCHIVED.value())
                .set(DigitalEmployeeMemory::getUpdatedAt, now));
        memory.setStatus(MemoryStatus.ARCHIVED.value());
        memory.setUpdatedAt(now);
        return toRecord(memory);
    }

    @Override
    @Transactional
    public MemoryRecord supersede(
            UUID departmentId,
            UUID memoryId,
            CreateMemoryRequest replacement
    ) {
        DigitalEmployeeMemory old = requireOwnedMemory(departmentId, memoryId);
        if (!MemoryStatus.ACTIVE.value().equals(old.getStatus())) {
            throw new BusinessException(409, "这条记忆已归档，不能再被替代。");
        }
        DigitalEmployeeMemory created = buildMemory(departmentId, old.getDigitalEmployeeId(), replacement);
        memoryMapper.insert(created);

        LocalDateTime now = LocalDateTime.now();
        memoryMapper.update(null, new LambdaUpdateWrapper<DigitalEmployeeMemory>()
                .eq(DigitalEmployeeMemory::getId, memoryId)
                .set(DigitalEmployeeMemory::getStatus, MemoryStatus.ARCHIVED.value())
                .set(DigitalEmployeeMemory::getSupersededBy, created.getId())
                .set(DigitalEmployeeMemory::getUpdatedAt, now));
        return toRecord(created);
    }

    /**
     * 构造并校验一条新记忆（不落库）。
     */
    private DigitalEmployeeMemory buildMemory(
            UUID departmentId,
            UUID digitalEmployeeId,
            CreateMemoryRequest request
    ) {
        if (request == null) {
            throw new BusinessException(400, "记忆参数不能为空。");
        }
        String content = request.content() == null ? "" : request.content().trim();
        if (content.isEmpty()) {
            throw new BusinessException(400, "记忆内容不能为空。");
        }
        if (content.length() > 4000) {
            throw new BusinessException(400, "记忆内容不能超过 4000 个字符。");
        }

        MemoryType type = MemoryType.fromValue(request.memoryType());
        if (type == null) {
            if (request.memoryType() != null && !request.memoryType().isBlank()) {
                throw new BusinessException(400, "记忆类型不正确。");
            }
            type = MemoryType.PROJECT;
        }

        int importance = request.importance() == null ? DEFAULT_IMPORTANCE : request.importance();
        if (importance < MIN_IMPORTANCE || importance > MAX_IMPORTANCE) {
            throw new BusinessException(400, "重要程度必须在 1 到 5 之间。");
        }

        String summary = request.summary() == null ? "" : request.summary().trim();
        if (summary.length() > 200) {
            throw new BusinessException(400, "摘要不能超过 200 个字符。");
        }

        requireSourceInDepartment(
                departmentId,
                request.sourceSessionId(),
                request.sourceMessageId()
        );

        LocalDateTime now = LocalDateTime.now();
        return DigitalEmployeeMemory.builder()
                .id(UUID.randomUUID())
                .departmentId(departmentId)
                .digitalEmployeeId(digitalEmployeeId)
                .subjectUserId(request.subjectUserId())
                .content(content)
                .summary(summary)
                .memoryType(type.value())
                .importance(importance)
                .status(MemoryStatus.ACTIVE.value())
                .sourceSessionId(request.sourceSessionId())
                .sourceMessageId(request.sourceMessageId())
                .recallCount(0)
                .createdAt(now)
                .updatedAt(now)
                .build();
    }

    private void requireEmployeeInDepartment(UUID departmentId, UUID digitalEmployeeId) {
        if (departmentId == null || digitalEmployeeId == null) {
            throw new BusinessException(400, "缺少部门或数字员工。");
        }
        DigitalEmployee employee = digitalEmployeeMapper.selectById(digitalEmployeeId);
        if (employee == null || !departmentId.equals(employee.getDepartmentId())) {
            throw new BusinessException(404, "数字员工不存在或不属于当前部门。");
        }
    }

    private DigitalEmployeeMemory requireOwnedMemory(UUID departmentId, UUID memoryId) {
        if (departmentId == null || memoryId == null) {
            throw new BusinessException(400, "缺少部门或记忆。");
        }
        DigitalEmployeeMemory memory = memoryMapper.selectById(memoryId);
        if (memory == null || !departmentId.equals(memory.getDepartmentId())) {
            throw new BusinessException(404, "记忆不存在或不属于当前部门。");
        }
        return memory;
    }

    /**
     * 来源会话和来源消息必须属于同一个部门。
     */
    private void requireSourceInDepartment(
            UUID departmentId,
            UUID sourceSessionId,
            UUID sourceMessageId
    ) {
        if (sourceSessionId != null) {
            Session session = sessionMapper.selectById(sourceSessionId);
            if (session == null || !departmentId.equals(session.getDepartmentId())) {
                throw new BusinessException(400, "来源会话不属于当前部门。");
            }
        }
        if (sourceMessageId != null) {
            Message message = messageMapper.selectById(sourceMessageId);
            if (message == null) {
                throw new BusinessException(400, "来源消息不存在。");
            }
            Session session = message.getSessionId() == null
                    ? null
                    : sessionMapper.selectById(message.getSessionId());
            if (session == null || !departmentId.equals(session.getDepartmentId())) {
                throw new BusinessException(400, "来源消息不属于当前部门。");
            }
        }
    }

    private LambdaQueryWrapper<DigitalEmployeeMemory> activeQuery(
            UUID departmentId,
            UUID digitalEmployeeId
    ) {
        return new LambdaQueryWrapper<DigitalEmployeeMemory>()
                .eq(DigitalEmployeeMemory::getDepartmentId, departmentId)
                .eq(DigitalEmployeeMemory::getDigitalEmployeeId, digitalEmployeeId)
                .eq(DigitalEmployeeMemory::getStatus, MemoryStatus.ACTIVE.value())
                .orderByDesc(DigitalEmployeeMemory::getImportance)
                .orderByDesc(DigitalEmployeeMemory::getCreatedAt);
    }

    private LambdaQueryWrapper<DigitalEmployeeMemory> visibleQuery(
            UUID departmentId,
            UUID digitalEmployeeId,
            UUID viewerUserId
    ) {
        LambdaQueryWrapper<DigitalEmployeeMemory> query = activeQuery(departmentId, digitalEmployeeId);
        if (viewerUserId == null) {
            return query.isNull(DigitalEmployeeMemory::getSubjectUserId);
        }
        return query.and(wrapper -> wrapper
                .isNull(DigitalEmployeeMemory::getSubjectUserId)
                .or()
                .eq(DigitalEmployeeMemory::getSubjectUserId, viewerUserId));
    }

    /**
     * 把问题拆成用于匹配的词：按非字母/数字切分，丢掉长度小于 2 的片段。
     */
    private static List<String> tokenize(String query) {
        if (query == null || query.isBlank()) {
            return List.of();
        }
        List<String> tokens = new ArrayList<>();
        for (String part : query.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+")) {
            String token = part.trim();
            if (token.length() >= 2) {
                tokens.add(token);
            }
        }
        return tokens;
    }

    /**
     * 相关程度，取值 0-1。没有向量检索时：
     * 摘要或内容包含完整的词记 1；否则对长度不小于 3 的词按两字片段计算命中比例。
     */
    private static double relevance(DigitalEmployeeMemory memory, List<String> tokens) {
        if (tokens.isEmpty()) {
            return 0.0;
        }
        String text = ((memory.getSummary() == null ? "" : memory.getSummary()) + "\n"
                + (memory.getContent() == null ? "" : memory.getContent()))
                .toLowerCase(Locale.ROOT);
        double best = 0.0;
        for (String token : tokens) {
            if (text.contains(token)) {
                return 1.0;
            }
            if (token.length() >= 3) {
                int total = token.length() - 1;
                int hit = 0;
                for (int index = 0; index + 2 <= token.length(); index++) {
                    if (text.contains(token.substring(index, index + 2))) {
                        hit++;
                    }
                }
                best = Math.max(best, hit / (double) total);
            }
        }
        return best;
    }

    private static double recency(LocalDateTime createdAt, LocalDateTime now) {
        if (createdAt == null) {
            return 0.0;
        }
        long days = Math.max(0, Duration.between(createdAt, now).toDays());
        return Math.pow(0.5, days / RECENCY_HALF_LIFE_DAYS);
    }

    private static MemoryRecord toRecord(DigitalEmployeeMemory memory) {
        return new MemoryRecord(
                memory.getId(),
                memory.getDigitalEmployeeId(),
                memory.getDepartmentId(),
                memory.getSubjectUserId(),
                memory.getContent(),
                memory.getSummary(),
                memory.getMemoryType(),
                memory.getImportance() == null ? DEFAULT_IMPORTANCE : memory.getImportance(),
                memory.getStatus(),
                memory.getSupersededBy(),
                memory.getSourceSessionId(),
                memory.getSourceMessageId(),
                memory.getLastRecalledAt(),
                memory.getRecallCount() == null ? 0 : memory.getRecallCount(),
                memory.getCreatedAt(),
                memory.getUpdatedAt()
        );
    }
}
