-- =====================================================================
-- MediLink — schéma de la base de données SQLite
-- Chaque table a une clé primaire "id". Les clés étrangères (REFERENCES)
-- relient les tables entre elles ; ON DELETE CASCADE supprime automatiquement
-- les lignes liées (ex. supprimer un compte supprime ses documents).
-- =====================================================================

-- Utilisateurs : patients ET médecins (colonne "role").
-- Les listes (allergies, antécédents…) sont stockées en texte JSON, ex. '["Pénicilline"]'.
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  role          TEXT NOT NULL CHECK (role IN ('patient', 'medecin')),
  prenom        TEXT NOT NULL,
  nom           TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  tel           TEXT NOT NULL DEFAULT '',
  color         TEXT NOT NULL DEFAULT '#0E6B74',
  created_at    TEXT NOT NULL,
  -- Champs du patient
  naissance     TEXT NOT NULL DEFAULT '',
  sexe          TEXT NOT NULL DEFAULT '',
  ville         TEXT NOT NULL DEFAULT '',
  couverture    TEXT NOT NULL DEFAULT '',
  urgence       TEXT NOT NULL DEFAULT '',
  groupe        TEXT NOT NULL DEFAULT '',
  taille        TEXT NOT NULL DEFAULT '',
  poids         TEXT NOT NULL DEFAULT '',
  allergies     TEXT NOT NULL DEFAULT '[]',
  antecedents   TEXT NOT NULL DEFAULT '[]',
  traitements   TEXT NOT NULL DEFAULT '[]',
  vaccins       TEXT NOT NULL DEFAULT '[]',
  tags          TEXT NOT NULL DEFAULT '[]',
  -- Champs du médecin
  spec          TEXT NOT NULL DEFAULT '',
  ordre         TEXT NOT NULL DEFAULT '',
  adresse       TEXT NOT NULL DEFAULT ''
);

-- Sessions de connexion : un jeton aléatoire par connexion, avec une date d'expiration
CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

-- Horaires du cabinet d'un médecin (une ligne par plage : "Lun – Ven", "Samedi"…)
CREATE TABLE IF NOT EXISTS doctor_hours (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  doctor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  jour      TEXT NOT NULL,
  heures    TEXT NOT NULL
);

-- Ordonnances rédigées par un médecin pour un patient…
CREATE TABLE IF NOT EXISTS prescriptions (
  id         TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       TEXT NOT NULL
);
-- …et leurs lignes (relation "1 ordonnance -> plusieurs médicaments")
CREATE TABLE IF NOT EXISTS prescription_items (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  prescription_id TEXT NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
  medicament      TEXT NOT NULL,
  posologie       TEXT NOT NULL DEFAULT '',
  duree           TEXT NOT NULL DEFAULT ''
);

-- Documents du coffre-fort d'un patient (le fichier lui-même est sur le disque, dans uploads/)
CREATE TABLE IF NOT EXISTS documents (
  id              TEXT PRIMARY KEY,
  patient_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  titre           TEXT NOT NULL,
  categorie       TEXT NOT NULL CHECK (categorie IN ('analyse', 'radio', 'ordonnance', 'cr')),
  date            TEXT NOT NULL,
  source          TEXT NOT NULL DEFAULT '',
  type            TEXT NOT NULL DEFAULT '',
  taille          TEXT NOT NULL DEFAULT '',
  file_path       TEXT,
  file_name       TEXT,
  prescription_id TEXT REFERENCES prescriptions(id) ON DELETE SET NULL,
  created_at      TEXT NOT NULL
);

-- Partage d'un document avec un médecin (relation "plusieurs à plusieurs")
CREATE TABLE IF NOT EXISTS document_shares (
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  doctor_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (document_id, doctor_id)
);

-- Médecins autorisés par un patient (consentement)
CREATE TABLE IF NOT EXISTS access (
  id         TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  since      TEXT NOT NULL,
  UNIQUE (patient_id, doctor_id)
);

-- Rendez-vous entre un patient et un médecin
CREATE TABLE IF NOT EXISTS appointments (
  id         TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       TEXT NOT NULL,
  heure      TEXT NOT NULL,
  duree      INTEGER NOT NULL DEFAULT 30,
  motif      TEXT NOT NULL DEFAULT '',
  statut     TEXT NOT NULL DEFAULT 'attente' CHECK (statut IN ('attente', 'confirme', 'refuse', 'annule', 'termine')),
  created_at TEXT NOT NULL
);
-- Un médecin ne peut pas avoir deux RDV actifs sur le même créneau
CREATE UNIQUE INDEX IF NOT EXISTS one_appointment_per_slot
  ON appointments (doctor_id, date, heure) WHERE statut IN ('attente', 'confirme', 'termine');

-- Rappels personnels d'un patient (médicaments, vaccins…)
CREATE TABLE IF NOT EXISTS reminders (
  id         TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       TEXT NOT NULL CHECK (type IN ('med', 'rdv', 'vac', 'ana')),
  titre      TEXT NOT NULL,
  detail     TEXT NOT NULL DEFAULT '',
  fin        TEXT NOT NULL DEFAULT '',
  actif      INTEGER NOT NULL DEFAULT 1
);

-- Notes de consultation écrites par un médecin
CREATE TABLE IF NOT EXISTS notes (
  id         TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       TEXT NOT NULL,
  motif      TEXT NOT NULL,
  examen     TEXT NOT NULL DEFAULT '',
  diagnostic TEXT NOT NULL DEFAULT '',
  conduite   TEXT NOT NULL DEFAULT ''
);

-- Messages du formulaire de contact (et demandes "mot de passe oublié")
CREATE TABLE IF NOT EXISTS messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nom        TEXT NOT NULL,
  email      TEXT NOT NULL,
  profil     TEXT NOT NULL DEFAULT '',
  message    TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- Demandes de réinitialisation du mot de passe : on ne garde que l'empreinte (hash) du jeton envoyé par e-mail
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
