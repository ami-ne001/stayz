package com.stayz.config;

import com.stayz.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.nio.charset.StandardCharsets;

/**
 * Populates the MySQL database with sample Stayz data on the very first run
 * (only when the users table is empty).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DatabaseSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final DataSource dataSource;

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 0) {
            log.debug("Database already contains users; skipping initial seed.");
            return;
        }

        ClassPathResource seedResource = new ClassPathResource("db/seed.sql");
        if (!seedResource.exists()) {
            log.warn("Seed script classpath:db/seed.sql not found; skipping automatic seeding.");
            return;
        }

        log.info("Empty database detected — seeding initial Stayz dataset from db/seed.sql...");
        ResourceDatabasePopulator populator = new ResourceDatabasePopulator();
        populator.addScript(seedResource);
        populator.setSqlScriptEncoding(StandardCharsets.UTF_8.name());
        populator.execute(dataSource);
        log.info("Stayz database seeded successfully.");
    }
}
