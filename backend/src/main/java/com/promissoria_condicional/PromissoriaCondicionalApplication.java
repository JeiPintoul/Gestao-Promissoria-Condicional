package com.promissoria_condicional;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class PromissoriaCondicionalApplication {

	public static void main(String[] args) {
		SpringApplication.run(PromissoriaCondicionalApplication.class, args);
	}

}
