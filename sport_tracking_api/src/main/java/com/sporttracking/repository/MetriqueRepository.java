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

import com.sporttracking.model.FrequenceCardiaqueDataPointDto;
import com.sporttracking.model.MetriqueDto;
import com.sporttracking.model.VfcDataPointDto;

@Repository
public class MetriqueRepository {

    private final DataSource dataSource;

    public MetriqueRepository(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public MetriqueDto insert(MetriqueDto metrique) throws SQLException {
        String sql = "INSERT INTO metriques "
                + "(id_utilisateur, vfc_moyenne, vfc_moyenne_semaine, vfc_max, vfc_status, score_sommeil, "
                + "min_frequence_cardiaque, moyenne_fc_repos, date, nombre_pas) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            bind(statement, metrique);
            statement.executeUpdate();
            return new MetriqueDto(lastInsertedId(connection), metrique.idUtilisateur(),
                    metrique.vfcMoyenne(), metrique.vfcMoyenneSemaine(), metrique.vfcMax(), metrique.vfcStatus(),
                    metrique.scoreSommeil(), metrique.minFrequenceCardiaque(),
                    metrique.moyenneFcRepos(), metrique.date(), metrique.nombrePas());
        }
    }

    public Optional<MetriqueDto> findById(int id) throws SQLException {
        String sql = "SELECT id, id_utilisateur, vfc_moyenne, vfc_moyenne_semaine, vfc_max, vfc_status, score_sommeil, "
                + "min_frequence_cardiaque, moyenne_fc_repos, date, nombre_pas "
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

    public Optional<MetriqueDto> findByDate(String date) throws SQLException {
        String sql = "SELECT id, id_utilisateur, vfc_moyenne, vfc_moyenne_semaine, vfc_max, vfc_status, score_sommeil, "
                + "min_frequence_cardiaque, moyenne_fc_repos, date, nombre_pas "
                + "FROM metriques WHERE date = ? ORDER BY id LIMIT 1";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, date);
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
                        "SELECT id, id_utilisateur, vfc_moyenne, vfc_moyenne_semaine, vfc_max, vfc_status, score_sommeil, "
                                + "min_frequence_cardiaque, moyenne_fc_repos, date, nombre_pas "
                                + "FROM metriques ORDER BY id")) {
            while (result.next()) {
                metriques.add(readMetrique(result));
            }
        }
        return metriques;
    }

    public List<VfcDataPointDto> findVfcHistory(
            int idUtilisateur, String dateDebut, String dateFin) throws SQLException {
        String sql = "SELECT date, "
                + "CASE WHEN vfc_moyenne_semaine IS NOT NULL THEN vfc_moyenne_semaine "
                + "WHEN vfc_max IS NOT NULL THEN vfc_moyenne END AS vfc_moyenne_semaine, "
                + "CASE WHEN vfc_moyenne_semaine IS NOT NULL THEN vfc_moyenne "
                + "WHEN vfc_max IS NOT NULL THEN vfc_max ELSE vfc_moyenne END AS vfc_moyenne "
                + "FROM metriques WHERE id_utilisateur = ? AND date >= ? AND date <= ? "
                + "ORDER BY date, id";
        List<VfcDataPointDto> points = new ArrayList<>();
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, idUtilisateur);
            statement.setString(2, dateDebut);
            statement.setString(3, dateFin);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    points.add(new VfcDataPointDto(
                            result.getString("date"),
                            nullableInteger(result, "vfc_moyenne_semaine"),
                            nullableInteger(result, "vfc_moyenne")));
                }
            }
        }
        return points;
    }

    public List<FrequenceCardiaqueDataPointDto> findFrequenceCardiaqueHistory(
            int idUtilisateur, String dateDebut, String dateFin) throws SQLException {
        String sql = "SELECT date, min_frequence_cardiaque, moyenne_fc_repos "
                + "FROM metriques WHERE id_utilisateur = ? AND date >= ? AND date <= ? "
                + "ORDER BY date, id";
        List<FrequenceCardiaqueDataPointDto> points = new ArrayList<>();
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, idUtilisateur);
            statement.setString(2, dateDebut);
            statement.setString(3, dateFin);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    points.add(new FrequenceCardiaqueDataPointDto(
                            result.getString("date"),
                            nullableInteger(result, "min_frequence_cardiaque"),
                            nullableInteger(result, "moyenne_fc_repos")));
                }
            }
        }
        return points;
    }

    public boolean update(int id, MetriqueDto metrique) throws SQLException {
        String sql = "UPDATE metriques SET id_utilisateur = ?, vfc_moyenne = ?, "
                + "vfc_moyenne_semaine = ?, vfc_max = ?, "
                + "vfc_status = ?, score_sommeil = ?, min_frequence_cardiaque = ?, "
                + "moyenne_fc_repos = ?, date = ?, nombre_pas = ? WHERE id = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            bind(statement, metrique);
            statement.setInt(11, id);
            return statement.executeUpdate() == 1;
        }
    }

    private void bind(PreparedStatement statement, MetriqueDto metrique) throws SQLException {
        statement.setObject(1, metrique.idUtilisateur());
        statement.setObject(2, metrique.vfcMoyenne());
        statement.setObject(3, metrique.vfcMoyenneSemaine());
        statement.setObject(4, metrique.vfcMax());
        statement.setString(5, metrique.vfcStatus());
        statement.setObject(6, metrique.scoreSommeil());
        statement.setObject(7, metrique.minFrequenceCardiaque());
        statement.setObject(8, metrique.moyenneFcRepos());
        statement.setString(9, metrique.date());
        statement.setObject(10, metrique.nombrePas());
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
                nullableInteger(result, "vfc_moyenne"),
                nullableInteger(result, "vfc_moyenne_semaine"),
                nullableInteger(result, "vfc_max"),
                result.getString("vfc_status"),
                nullableInteger(result, "score_sommeil"),
                nullableInteger(result, "min_frequence_cardiaque"),
                nullableInteger(result, "moyenne_fc_repos"),
                result.getString("date"),
                nullableInteger(result, "nombre_pas"));
    }

    private Integer nullableInteger(ResultSet result, String column) throws SQLException {
        int value = result.getInt(column);
        return result.wasNull() ? null : value;
    }
}
