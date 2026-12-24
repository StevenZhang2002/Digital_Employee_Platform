package com.digital.employment;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

/**
 * 数字化就业平台 - 应用启动类
 */
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class DigitalEmploymentApplication {

    public static void main(String[] args) {
        SpringApplication.run(DigitalEmploymentApplication.class, args);
    }
}
