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

import com.sporttracking.model.SeanceDto;

@Repository
public class SeanceRepository {

    private static final String COLUMNS = "id, id_utilisateur, type_sport, type_seance, rendement, "
            + "t_zone_1, t_zone_2, t_zone_3, t_zone_4, t_zone_5, t_total, distance, puissance_moyenne, "
            + "fc_moyenne, date, commentaire, activity_id";

    private final DataSource dataSource;

    public SeanceRepository(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public SeanceDto insert(SeanceDto seance) throws SQLException {
        String sql = "INSERT INTO seances (id_utilisateur, type_sport, type_seance, rendement, "
                + "t_zone_1, t_zone_2, t_zone_3, t_zone_4, t_zone_5, t_total, distance, puissance_moyenne, "
                + "fc_moyenne, date, commentaire, activity_id) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            bind(statement, seance);
            statement.executeUpdate();
            return withId(lastInsertedId(connection), seance);
        }
    }

    public Optional<SeanceDto> findById(int id) throws SQLException {
        String sql = "SELECT " + COLUMNS + " FROM seances WHERE id = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, id);
            try (ResultSet result = statement.executeQuery()) {
                return result.next()
                        ? Optional.of(readSeance(result))
                        : Optional.empty();
            }
        }
    }

    public List<SeanceDto> findByUserAndDate(int idUtilisateur, String date) throws SQLException {
        String sql = "SELECT " + COLUMNS
                + " FROM seances WHERE id_utilisateur = ? AND date = ? ORDER BY id";
        List<SeanceDto> seances = new ArrayList<>();
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, idUtilisateur);
            statement.setString(2, date);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    seances.add(readSeance(result));
                }
            }
        }
        return seances;
    }

    public List<SeanceDto> findByUserAndDateRange(
            int idUtilisateur, String dateDebut, String dateFin) throws SQLException {
        String sql = "SELECT " + COLUMNS
                + " FROM seances WHERE id_utilisateur = ? AND date >= ? AND date <= ? ORDER BY date, id";
        List<SeanceDto> seances = new ArrayList<>();
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, idUtilisateur);
            statement.setString(2, dateDebut);
            statement.setString(3, dateFin);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    seances.add(readSeance(result));
                }
            }
        }
        return seances;
    }

    public boolean updateCommentaire(int id, int idUtilisateur, String commentaire) throws SQLException {
        String sql = "UPDATE seances SET commentaire = ? WHERE id = ? AND id_utilisateur = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, commentaire);
            statement.setInt(2, id);
            statement.setInt(3, idUtilisateur);
            return statement.executeUpdate() == 1;
        }
    }

    public boolean updatePuissance(int id, int idUtilisateur, Double puissanceMoyenne) throws SQLException {
        String sql = "UPDATE seances SET puissance_moyenne = ? WHERE id = ? AND id_utilisateur = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setObject(1, puissanceMoyenne);
            statement.setInt(2, id);
            statement.setInt(3, idUtilisateur);
            return statement.executeUpdate() == 1;
        }
    }

    public boolean updateFrequenceCardiaque(int id, int idUtilisateur, Double fcMoyenne) throws SQLException {
        String sql = "UPDATE seances SET fc_moyenne = ? WHERE id = ? AND id_utilisateur = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setObject(1, fcMoyenne);
            statement.setInt(2, id);
            statement.setInt(3, idUtilisateur);
            return statement.executeUpdate() == 1;
        }
    }

    public boolean existsByActivityId(String activityId) throws SQLException {
        String sql = "SELECT 1 FROM seances WHERE activity_id = ? LIMIT 1";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, activityId);
            try (ResultSet result = statement.executeQuery()) {
                return result.next();
            }
        }
    }

    public void updateMissingImportedMetrics(
            int idUtilisateur, String activityId, Double puissanceMoyenne, Double fcMoyenne) throws SQLException {
        String sql = "UPDATE seances SET puissance_moyenne = COALESCE(puissance_moyenne, ?), "
                + "fc_moyenne = COALESCE(fc_moyenne, ?) WHERE id_utilisateur = ? AND activity_id = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setObject(1, puissanceMoyenne);
            statement.setObject(2, fcMoyenne);
            statement.setInt(3, idUtilisateur);
            statement.setString(4, activityId);
            statement.executeUpdate();
        }
    }

    public List<SeanceDto> findAll() throws SQLException {
        List<SeanceDto> seances = new ArrayList<>();
        try (Connection connection = dataSource.getConnection();
                Statement statement = connection.createStatement();
                ResultSet result = statement.executeQuery("SELECT " + COLUMNS + " FROM seances ORDER BY id")) {
            while (result.next()) {
                seances.add(readSeance(result));
            }
        }
        return seances;
    }

    public boolean update(int id, SeanceDto seance) throws SQLException {
        String sql = "UPDATE seances SET id_utilisateur = ?, type_sport = ?, type_seance = ?, "
                + "rendement = ?, t_zone_1 = ?, t_zone_2 = ?, t_zone_3 = ?, t_zone_4 = ?, "
                + "t_zone_5 = ?, t_total = ?, distance = ?, puissance_moyenne = ?, fc_moyenne = ?, "
                + "date = ?, commentaire = ?, activity_id = ? WHERE id = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            bind(statement, seance);
            statement.setInt(17, id);
            return statement.executeUpdate() == 1;
        }
    }

    private void bind(PreparedStatement statement, SeanceDto seance) throws SQLException {
        statement.setObject(1, seance.idUtilisateur());
        statement.setString(2, seance.typeSport());
        statement.setString(3, seance.typeSeance());
        statement.setObject(4, seance.rendement());
        statement.setObject(5, seance.tZone1());
        statement.setObject(6, seance.tZone2());
        statement.setObject(7, seance.tZone3());
        statement.setObject(8, seance.tZone4());
        statement.setObject(9, seance.tZone5());
        statement.setObject(10, seance.tTotal());
        statement.setObject(11, seance.distance());
        statement.setObject(12, seance.puissanceMoyenne());
        statement.setObject(13, seance.fcMoyenne());
        statement.setString(14, seance.date());
        statement.setString(15, seance.commentaire());
        statement.setString(16, seance.activityId());
    }

    private int lastInsertedId(Connection connection) throws SQLException {
        try (Statement statement = connection.createStatement();
                ResultSet result = statement.executeQuery("SELECT last_insert_rowid()")) {
            result.next();
            return result.getInt(1);
        }
    }

    private SeanceDto readSeance(ResultSet result) throws SQLException {
        return new SeanceDto(
                result.getInt("id"),
                nullableInteger(result, "id_utilisateur"),
                result.getString("type_sport"),
                result.getString("type_seance"),
                nullableDouble(result, "rendement"),
                nullableDouble(result, "t_zone_1"),
                nullableDouble(result, "t_zone_2"),
                nullableDouble(result, "t_zone_3"),
                nullableDouble(result, "t_zone_4"),
                nullableDouble(result, "t_zone_5"),
                nullableDouble(result, "t_total"),
                nullableDouble(result, "distance"),
                nullableDouble(result, "puissance_moyenne"),
                nullableDouble(result, "fc_moyenne"),
                result.getString("date"),
                result.getString("commentaire"),
                result.getString("activity_id"));
    }

    private Integer nullableInteger(ResultSet result, String column) throws SQLException {
        int value = result.getInt(column);
        return result.wasNull() ? null : value;
    }

    private Double nullableDouble(ResultSet result, String column) throws SQLException {
        double value = result.getDouble(column);
        return result.wasNull() ? null : value;
    }

    private SeanceDto withId(int id, SeanceDto seance) {
        return new SeanceDto(id, seance.idUtilisateur(), seance.typeSport(), seance.typeSeance(),
                seance.rendement(), seance.tZone1(), seance.tZone2(), seance.tZone3(),
                seance.tZone4(), seance.tZone5(), seance.tTotal(), seance.distance(),
                seance.puissanceMoyenne(), seance.fcMoyenne(), seance.date(),
                seance.commentaire(), seance.activityId());
    }
}
