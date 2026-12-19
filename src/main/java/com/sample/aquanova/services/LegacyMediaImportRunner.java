package com.sample.aquanova.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(
        name = "aquanova.migration.import-legacy-media",
        havingValue = "true")
public class LegacyMediaImportRunner implements ApplicationRunner {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(LegacyMediaImportRunner.class);

    private final LegacyMediaImportService importService;

    @Value("${aquanova.migration.backup-confirmed:false}")
    private boolean backupConfirmed;

    public LegacyMediaImportRunner(
            LegacyMediaImportService importService) {
        this.importService = importService;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!backupConfirmed) {
            throw new IllegalStateException(
                    "Legacy media import requires an explicit backup "
                            + "confirmation setting");
        }
        int imported = importService.importMissingMedia();
        LOGGER.info(
                "AquaNova legacy media import completed; imported "
                        + imported + " media records without deleting "
                        + "source files.");
    }
}
