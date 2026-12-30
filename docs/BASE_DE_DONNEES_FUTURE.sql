-- PROPOSITION DE MODÈLE POUR LA FUTURE VERSION SERVEUR (NON CONNECTÉE À LA DÉMO)
-- MariaDB / MySQL. À adapter et sécuriser avant toute utilisation professionnelle.
-- Les comptes, la journalisation d'accès et les règles de conservation seront conçus avant mise en production.

CREATE TABLE clients (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    type_client ENUM('particulier','professionnel') NOT NULL DEFAULT 'particulier',
    nom VARCHAR(180) NOT NULL, -- nom affiché
    civilite ENUM('','mme','m') NOT NULL DEFAULT '',
    nom_personne VARCHAR(120) NULL,
    prenom VARCHAR(80) NULL,
    raison_sociale VARCHAR(120) NULL,
    siret CHAR(14) NULL,
    fonction_contact VARCHAR(80) NULL,
    adresse_facturation TEXT NULL,
    email VARCHAR(254) NULL,
    telephone VARCHAR(40) NULL,
    adresse TEXT NULL,
    notes TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE visites (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    client_id BIGINT UNSIGNED NOT NULL,
    date_visite DATE NOT NULL,
    statut ENUM('brouillon','terminee') NOT NULL DEFAULT 'brouillon',
    notes_generales TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pieces (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    visite_id BIGINT UNSIGNED NOT NULL,
    nom VARCHAR(100) NOT NULL,
    etat_proprete VARCHAR(50) NOT NULL DEFAULT 'non_evalue',
    encombrement VARCHAR(50) NOT NULL DEFAULT 'non_evalue',
    travaux_json JSON NULL,
    signalements_json JSON NULL,
    notes TEXT NULL,
    FOREIGN KEY (visite_id) REFERENCES visites(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE observations_nuisibles (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    piece_id BIGINT UNSIGNED NOT NULL,
    type_nuisible VARCHAR(100) NOT NULL,
    statut ENUM('suspecte','observe','signale_client') NOT NULL,
    notes TEXT NULL,
    FOREIGN KEY (piece_id) REFERENCES pieces(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE photos (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    piece_id BIGINT UNSIGNED NOT NULL,
    chemin_stockage VARCHAR(500) NOT NULL,
    type_photo ENUM('avant','apres') NOT NULL,
    ajout_le DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    autorisation_publication BOOLEAN NOT NULL DEFAULT FALSE,
    FOREIGN KEY (piece_id) REFERENCES pieces(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE documents (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    client_id BIGINT UNSIGNED NOT NULL,
    visite_id BIGINT UNSIGNED NULL,
    type_document ENUM('devis','facture','autre') NOT NULL,
    date_document DATE NOT NULL,
    numero VARCHAR(60) NULL,
    montant_ttc DECIMAL(10,2) NULL,
    nom_fichier VARCHAR(255) NOT NULL,
    chemin_stockage VARCHAR(500) NOT NULL,
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT,
    FOREIGN KEY (visite_id) REFERENCES visites(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Les fichiers photo et PDF ne seront PAS rendus publics via URL directe ;
-- accès authentifié, contrôle d'autorisation, sauvegardes, chiffrement selon besoins.
