package com.sporttracking.repository;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import javax.sql.DataSource;

import org.springframework.stereotype.Repository;

import com.sporttracking.model.MetriqueDto;

@Repository
public class MetriqueRepository {

    private final DataSource dataSource;

    public MetriqueRepository(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public MetriqueDto insert(MetriqueDto metrique) throws SQLException {
        String sql = "INSERT INTO metriques "
                + "(id_utilisateur, vfc, score_sommeil, min_frequence_cardiaque, date) "
                + "VALUES (?, ?, ?, ?, ?)";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            bind(statement, metrique);
            statement.executeUpdate();
            return new MetriqueDto(lastInsertedId(connection), metrique.idUtilisateur(), metrique.vfc(),
                    metrique.scoreSommeil(), metrique.minFrequenceCardiaque(), metrique.date());
        }
    }

    public Optional<MetriqueDto> findById(int id) throws SQLException {
        String sql = "SELECT id, id_utilisateur, vfc, score_sommeil, min_frequence_cardiaque, date "
                + "FROM metriques WHERE id = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, id);
            try (ResultSet result = statement.executeQuery()) {
                return result.next()
                        ? Optional.of(readMetrique(result))
                        : Optional.empty();
            }
        }
    }

    public List<MetriqueDto> findAll() throws SQLException {
        List<MetriqueDto> metriques = new ArrayList<>();
        try (Connection connection = dataSource.getConnection();
                Statement statement = connection.createStatement();
                ResultSet result = statement.executeQuery(
                        "SELECT id, id_utilisateur, vfc, score_sommeil, min_frequence_cardiaque, date "
                                + "FROM metriques ORDER BY id")) {
            while (result.next()) {
                metriques.add(readMetrique(result));
            }
        }
        return metriques;
    }

    public boolean update(int id, MetriqueDto metrique) throws SQLException {
        String sql = "UPDATE metriques SET id_utilisateur = ?, vfc = ?, score_sommeil = ?, "
                + "min_frequence_cardiaque = ?, date = ? WHERE id = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            bind(statement, metrique);
            statement.setInt(6, id);
            return statement.executeUpdate() == 1;
        }
    }

    private void bind(PreparedStatement statement, MetriqueDto metrique) throws SQLException {
        statement.setObject(1, metrique.idUtilisateur());
        statement.setObject(2, metrique.vfc());
        statement.setObject(3, metrique.scoreSommeil());
        statement.setObject(4, metrique.minFrequenceCardiaque());
        statement.setString(5, metrique.date());
    }

    private int lastInsertedId(Connection connection) throws SQLException {
        try (Statement statement = connection.createStatement();
                ResultSet result = statement.executeQuery("SELECT last_insert_rowid()")) {
            result.next();
            return result.getInt(1);
        }
    }

    private MetriqueDto readMetrique(ResultSet result) throws SQLException {
        return new MetriqueDto(
                result.getInt("id"),
                nullableInteger(result, "id_utilisateur"),
                nullableInteger(result, "vfc"),
                nullableInteger(result, "score_sommeil"),
                nullableInteger(result, "min_frequence_cardiaque"),
                result.getString("date"));
    }

    private Integer nullableInteger(ResultSet result, String column) throws SQLException {
        int value = result.getInt(column);
        return result.wasNull() ? null : value;
    }
}
