package com.sample.aquanova;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class AquaNovaApplication {

	public static void main(String[] args) {
		SpringApplication.run(AquaNovaApplication.class, args);
	}

}
