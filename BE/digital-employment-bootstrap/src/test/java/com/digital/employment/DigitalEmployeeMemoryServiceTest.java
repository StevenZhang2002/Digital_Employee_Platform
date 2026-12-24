package com.digital.employment;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.digital.employment.common.exception.BusinessException;
import com.digital.employment.dao.mapper.DepartmentMapper;
import com.digital.employment.dao.mapper.DigitalEmployeeMapper;
import com.digital.employment.dao.mapper.DigitalEmployeeMemoryMapper;
import com.digital.employment.dao.mapper.UserMapper;
import com.digital.employment.model.dto.memory.CreateMemoryRequest;
import com.digital.employment.model.dto.memory.MemoryRecord;
import com.digital.employment.model.entity.Department;
import com.digital.employment.model.entity.DigitalEmployee;
import com.digital.employment.model.entity.DigitalEmployeeMemory;
import com.digital.employment.model.entity.User;
import com.digital.employment.service.DigitalEmployeeMemoryService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 使用本地数据库验证长期记忆服务。测试数据在结束时清理。
 */
@SpringBootTest
class DigitalEmployeeMemoryServiceTest {

    @Autowired
    private DigitalEmployeeMemoryService memoryService;
    @Autowired
    private DigitalEmployeeMemoryMapper memoryMapper;
    @Autowired
    private DigitalEmployeeMapper digitalEmployeeMapper;
    @Autowired
    private DepartmentMapper departmentMapper;
    @Autowired
    private UserMapper userMapper;

    private UUID departmentId;
    private UUID otherDepartmentId;
    private UUID employeeId;
    private UUID userA;
    private UUID userB;

    @BeforeEach
    void setUp() {
        LocalDateTime now = LocalDateTime.now();
        departmentId = UUID.randomUUID();
        otherDepartmentId = UUID.randomUUID();
        employeeId = UUID.randomUUID();
        userA = UUID.randomUUID();
        userB = UUID.randomUUID();

        departmentMapper.insert(Department.builder()
                .id(departmentId)
                .name("记忆测试部-" + departmentId)
                .status("active")
                .createdAt(now)
                .updatedAt(now)
                .build());
        departmentMapper.insert(Department.builder()
                .id(otherDepartmentId)
                .name("记忆测试其他部-" + otherDepartmentId)
                .status("active")
                .createdAt(now)
                .updatedAt(now)
                .build());
        digitalEmployeeMapper.insert(DigitalEmployee.builder()
                .id(employeeId)
                .departmentId(departmentId)
                .name("记忆测试员工")
                .systemPrompt("你是测试用的数字员工。")
                .soul("# 使命\n用于测试。")
                .status("active")
                .createdAt(now)
                .updatedAt(now)
                .build());
        insertUser(userA);
        insertUser(userB);
    }

    @AfterEach
    void tearDown() {
        memoryMapper.delete(new LambdaQueryWrapper<DigitalEmployeeMemory>()
                .and(wrapper -> wrapper
                        .eq(DigitalEmployeeMemory::getDepartmentId, departmentId)
                        .or()
                        .eq(DigitalEmployeeMemory::getDepartmentId, otherDepartmentId)));
        digitalEmployeeMapper.deleteById(employeeId);
        departmentMapper.deleteById(departmentId);
        departmentMapper.deleteById(otherDepartmentId);
        userMapper.deleteById(userA);
        userMapper.deleteById(userB);
    }

    @Test
    void memoriesAreIsolatedPerUserAndOnlyActiveOnesAreVisible() {
        MemoryRecord own = memoryService.create(departmentId, employeeId, request("王经理的办公室在五楼", 4, userA));
        memoryService.create(departmentId, employeeId, request("李总监的办公室在三楼", 4, userB));
        MemoryRecord shared = memoryService.create(departmentId, employeeId, request("报销需要部门负责人审批", 3, null));

        List<MemoryRecord> visibleToA = memoryService.listVisible(departmentId, employeeId, userA);
        assertEquals(2, visibleToA.size());
        assertTrue(visibleToA.stream().anyMatch(memory -> memory.id().equals(own.id())));
        assertTrue(visibleToA.stream().anyMatch(memory -> memory.id().equals(shared.id())));
        assertTrue(visibleToA.stream().noneMatch(memory -> userB.equals(memory.subjectUserId())));

        assertEquals(1, memoryService.listVisible(departmentId, employeeId, null).size());
        assertEquals(3, memoryService.listAll(departmentId, employeeId).size());

        memoryService.archive(departmentId, shared.id());
        assertEquals(1, memoryService.listVisible(departmentId, employeeId, userA).size());
        assertEquals(2, memoryService.listAll(departmentId, employeeId).size());
    }

    @Test
    void recallRanksRelevantMemoryFirstAndRecordsUsage() {
        MemoryRecord office = memoryService.create(departmentId, employeeId,
                new CreateMemoryRequest("王经理的办公室在五楼", "王经理办公室位置", "project", 3, userA, null, null));
        memoryService.create(departmentId, employeeId,
                new CreateMemoryRequest("报销需要部门负责人审批", "报销流程", "project", 3, userA, null, null));

        List<MemoryRecord> recalled = memoryService.recall(departmentId, employeeId, userA, "王经理办公室在哪", 2);

        assertEquals(2, recalled.size());
        assertEquals(office.id(), recalled.get(0).id());
        assertEquals(1, recalled.get(0).recallCount());
        assertNotNull(recalled.get(0).lastRecalledAt());
    }

    @Test
    void supersedeArchivesOldMemoryAndPointsToTheNewOne() {
        MemoryRecord old = memoryService.create(departmentId, employeeId, request("王经理的办公室在三楼", 3, userA));

        MemoryRecord created = memoryService.supersede(departmentId, old.id(),
                request("王经理上周搬到五楼了", 5, userA));

        DigitalEmployeeMemory archived = memoryMapper.selectById(old.id());
        assertEquals("archived", archived.getStatus());
        assertEquals(created.id(), archived.getSupersededBy());
        assertEquals("王经理的办公室在三楼", archived.getContent());

        List<MemoryRecord> visible = memoryService.listVisible(departmentId, employeeId, userA);
        assertEquals(1, visible.size());
        assertEquals(created.id(), visible.get(0).id());
        assertEquals(5, visible.get(0).importance());
    }

    @Test
    void crossDepartmentAndInvalidRequestsAreRejected() {
        BusinessException otherDepartment = assertThrows(BusinessException.class,
                () -> memoryService.create(otherDepartmentId, employeeId, request("越权写入", 3, null)));
        assertEquals(404, otherDepartment.getCode());

        MemoryRecord memory = memoryService.create(departmentId, employeeId, request("正常记忆", 3, null));
        assertThrows(BusinessException.class,
                () -> memoryService.archive(otherDepartmentId, memory.id()));

        assertThrows(BusinessException.class,
                () -> memoryService.create(departmentId, employeeId, request("  ", 3, null)));
        assertThrows(BusinessException.class,
                () -> memoryService.create(departmentId, employeeId,
                        new CreateMemoryRequest("类型错误", "", "unknown-type", 3, null, null, null)));
        assertThrows(BusinessException.class,
                () -> memoryService.create(departmentId, employeeId, request("重要程度错误", 9, null)));
    }

    private void insertUser(UUID id) {
        LocalDateTime now = LocalDateTime.now();
        String suffix = id.toString().substring(0, 8);
        userMapper.insert(User.builder()
                .id(id)
                .username("memory-test-" + suffix)
                .email("memory-test-" + suffix + "@example.com")
                .status("active")
                .superAdmin(false)
                .createdAt(now)
                .updatedAt(now)
                .build());
    }

    private CreateMemoryRequest request(String content, Integer importance, UUID subjectUserId) {
        return new CreateMemoryRequest(content, "", "project", importance, subjectUserId, null, null);
    }
}
