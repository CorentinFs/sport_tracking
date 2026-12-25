package com.sporttracking;

import java.sql.DriverManager;
import java.sql.SQLException;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class TrackingApplication {

	public static void main(String[] args) {
		connect();

		SpringApplication.run(TrackingApplication.class, args);
	}

	public static void connect() {
        // connection string
        var url = "jdbc:sqlite:c:/sqlite/db/chinook.db";

        try {
			var conn = DriverManager.getConnection(url);
            System.out.println("Connection to SQLite has been established.");
        } catch (SQLException e) {
            System.out.println(e.getMessage());
        }
    }

}
