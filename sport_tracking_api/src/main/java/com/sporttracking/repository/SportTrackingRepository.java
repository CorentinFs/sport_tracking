package com.sporttracking.repository;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.DriverManager;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public class SportTrackingRepository {

    private static final String DATABASE_SCRIPT = "templates/sport_tracking_database.sql";
    private Connection connection;

    public SportTrackingRepository(Connection connection) {
        this.connection = connection;
    }

    /**
     * Crée les tables manquantes et ajoute les colonnes présentes dans le modèle SQL
     * mais absentes de la base locale. Les changements non additifs sont signalés,
     * car ils nécessitent une migration qui préserve les données.
     */
    public void checkDatabase() throws SQLException {
        String sql = readDatabaseScript();

        try (Connection templateConnection = DriverManager.getConnection("jdbc:sqlite::memory:");
                Statement templateStatement = templateConnection.createStatement()) {
            executeSqlScript(templateStatement, sql);

            Map<String, Map<String, ColumnDefinition>> template = readTables(templateConnection);
            Map<String, Map<String, ColumnDefinition>> local = readTables(connection);
            validateExistingSchema(templateConnection, connection, template, local);

            try (Statement localStatement = connection.createStatement()) {
                executeSqlScript(localStatement, sql);
                addMissingColumns(localStatement, connection, template);
            }

            validateExistingSchema(templateConnection, connection, template, readTables(connection));
        }
    }

    private String readDatabaseScript() throws SQLException {
        try (InputStream input = getClass().getClassLoader().getResourceAsStream(DATABASE_SCRIPT)) {
            if (input == null) {
                throw new SQLException("Le fichier de schéma est introuvable : " + DATABASE_SCRIPT);
            }
            return new String(input.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new SQLException("Impossible de lire le fichier de schéma : " + DATABASE_SCRIPT, e);
        }
    }

    private void executeSqlScript(Statement statement, String sql) throws SQLException {
        for (String command : sql.split(";")) {
            if (!command.isBlank()) {
                statement.execute(command);
            }
        }
    }

    private Map<String, Map<String, ColumnDefinition>> readTables(Connection database) throws SQLException {
        Map<String, Map<String, ColumnDefinition>> tables = new LinkedHashMap<>();
        try (Statement statement = database.createStatement();
                ResultSet result = statement.executeQuery(
                        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")) {
            while (result.next()) {
                String table = result.getString("name");
                tables.put(table, readColumns(database, table));
            }
        }
        return tables;
    }

    private Map<String, ColumnDefinition> readColumns(Connection database, String table) throws SQLException {
        Map<String, ColumnDefinition> columns = new LinkedHashMap<>();
        String quotedTable = "\"" + table.replace("\"", "\"\"") + "\"";
        try (Statement statement = database.createStatement();
                ResultSet result = statement.executeQuery("PRAGMA table_info(" + quotedTable + ")")) {
            while (result.next()) {
                columns.put(result.getString("name"), new ColumnDefinition(
                        result.getString("type"),
                        result.getInt("notnull") != 0,
                        result.getString("dflt_value"),
                        result.getInt("pk")));
            }
        }
        return columns;
    }

    private void addMissingColumns(Statement statement, Connection database,
            Map<String, Map<String, ColumnDefinition>> template) throws SQLException {
        for (Map.Entry<String, Map<String, ColumnDefinition>> table : template.entrySet()) {
            Map<String, ColumnDefinition> localColumns = readColumns(database, table.getKey());
            for (Map.Entry<String, ColumnDefinition> column : table.getValue().entrySet()) {
                if (!localColumns.containsKey(column.getKey())) {
                    ColumnDefinition definition = column.getValue();
                    if (definition.primaryKeyPosition != 0) {
                        throw new SQLException("La colonne de clé primaire manquante "
                                + table.getKey() + "." + column.getKey()
                                + " ne peut pas être ajoutée automatiquement.");
                    }

                    StringBuilder command = new StringBuilder("ALTER TABLE ")
                            .append(quoteIdentifier(table.getKey()))
                            .append(" ADD COLUMN ")
                            .append(quoteIdentifier(column.getKey()));
                    if (!definition.type.isBlank()) {
                        command.append(" ").append(definition.type);
                    }
                    if (definition.notNull) {
                        command.append(" NOT NULL");
                    }
                    if (definition.defaultValue != null) {
                        command.append(" DEFAULT ").append(definition.defaultValue);
                    }
                    statement.execute(command.toString());
                }
            }
        }
    }

    private void validateExistingSchema(Connection templateConnection, Connection localConnection,
            Map<String, Map<String, ColumnDefinition>> template,
            Map<String, Map<String, ColumnDefinition>> local) throws SQLException {
        for (Map.Entry<String, Map<String, ColumnDefinition>> table : template.entrySet()) {
            Map<String, ColumnDefinition> localColumns = local.get(table.getKey());
            if (localColumns == null) {
                continue;
            }
            for (Map.Entry<String, ColumnDefinition> column : table.getValue().entrySet()) {
                ColumnDefinition actual = localColumns.get(column.getKey());
                if (actual != null && !column.getValue().matches(actual)) {
                    throw new SQLException("Schéma incompatible pour " + table.getKey() + "."
                            + column.getKey() + " ; une migration manuelle est nécessaire.");
                }
            }
            if (!readForeignKeys(templateConnection, table.getKey())
                    .equals(readForeignKeys(localConnection, table.getKey()))) {
                throw new SQLException("Les clés étrangères de la table " + table.getKey()
                        + " diffèrent du modèle ; une migration manuelle est nécessaire.");
            }
        }
    }

    private List<String> readForeignKeys(Connection database, String table) throws SQLException {
        List<String> foreignKeys = new ArrayList<>();
        try (Statement statement = database.createStatement();
                ResultSet result = statement.executeQuery("PRAGMA foreign_key_list("
                        + quoteIdentifier(table) + ")")) {
            while (result.next()) {
                foreignKeys.add(result.getInt("id") + "|" + result.getInt("seq") + "|"
                        + result.getString("table") + "|" + result.getString("from") + "|"
                        + result.getString("to") + "|" + result.getString("on_update") + "|"
                        + result.getString("on_delete") + "|" + result.getString("match"));
            }
        }
        return foreignKeys;
    }

    private String quoteIdentifier(String identifier) {
        return "\"" + identifier.replace("\"", "\"\"") + "\"";
    }

    private static class ColumnDefinition {
        private final String type;
        private final boolean notNull;
        private final String defaultValue;
        private final int primaryKeyPosition;

        private ColumnDefinition(String type, boolean notNull, String defaultValue, int primaryKeyPosition) {
            this.type = type == null ? "" : type;
            this.notNull = notNull;
            this.defaultValue = defaultValue;
            this.primaryKeyPosition = primaryKeyPosition;
        }

        private boolean matches(ColumnDefinition other) {
            return type.trim().toUpperCase(Locale.ROOT).equals(other.type.trim().toUpperCase(Locale.ROOT))
                    && notNull == other.notNull
                    && java.util.Objects.equals(defaultValue, other.defaultValue)
                    && primaryKeyPosition == other.primaryKeyPosition;
        }
    }
}
