package com.schemesathi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class SchemeSathiApplication {

    public static void main(String[] args) {

        SpringApplication.run(SchemeSathiApplication.class, args);
    }
}
