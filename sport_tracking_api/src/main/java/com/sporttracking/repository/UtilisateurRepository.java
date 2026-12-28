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

import com.sporttracking.model.UtilisateurDto;

@Repository
public class UtilisateurRepository {

    private final DataSource dataSource;

    public UtilisateurRepository(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public UtilisateurDto insert(UtilisateurDto utilisateur) throws SQLException {
        String sql = "INSERT INTO utilisateur (nom, cle_api) VALUES (?, ?)";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, utilisateur.nom());
            statement.setString(2, utilisateur.cleApi());
            statement.executeUpdate();
            return new UtilisateurDto(lastInsertedId(connection), utilisateur.nom(), utilisateur.cleApi());
        }
    }

    public Optional<UtilisateurDto> findById(int id) throws SQLException {
        String sql = "SELECT id, nom, cle_api FROM utilisateur WHERE id = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, id);
            try (ResultSet result = statement.executeQuery()) {
                return result.next()
                        ? Optional.of(readUtilisateur(result))
                        : Optional.empty();
            }
        }
    }

    public Optional<String> findApiKeyById(int id) throws SQLException {
        String sql = "SELECT cle_api FROM utilisateur WHERE id = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, id);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    return Optional.empty();
                }
                return Optional.ofNullable(result.getString("cle_api"));
            }
        }
    }

    public List<UtilisateurDto> findAll() throws SQLException {
        List<UtilisateurDto> utilisateurs = new ArrayList<>();
        try (Connection connection = dataSource.getConnection();
                Statement statement = connection.createStatement();
                ResultSet result = statement.executeQuery(
                        "SELECT id, nom, cle_api FROM utilisateur ORDER BY id")) {
            while (result.next()) {
                utilisateurs.add(readUtilisateur(result));
            }
        }
        return utilisateurs;
    }

    public boolean update(int id, UtilisateurDto utilisateur) throws SQLException {
        String sql = "UPDATE utilisateur SET nom = ?, cle_api = ? WHERE id = ?";
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, utilisateur.nom());
            statement.setString(2, utilisateur.cleApi());
            statement.setInt(3, id);
            return statement.executeUpdate() == 1;
        }
    }

    private int lastInsertedId(Connection connection) throws SQLException {
        try (Statement statement = connection.createStatement();
                ResultSet result = statement.executeQuery("SELECT last_insert_rowid()")) {
            result.next();
            return result.getInt(1);
        }
    }

    private UtilisateurDto readUtilisateur(ResultSet result) throws SQLException {
        return new UtilisateurDto(result.getInt("id"), result.getString("nom"), result.getString("cle_api"));
    }
}
