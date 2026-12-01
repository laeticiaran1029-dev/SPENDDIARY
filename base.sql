
CREATE DATABASE SpendDiary
CHARACTER SET utf8mb4
COLLATE utf8mb4_general_ci;

USE SpendDiary;

CREATE TABLE budget (
    id_budget INT AUTO_INCREMENT PRIMARY KEY,
    montant INT NOT NULL,
    date_budget DATE NOT NULL
);

CREATE TABLE depense (
    id_depense INT AUTO_INCREMENT PRIMARY KEY,
    montant INT NOT NULL,
    description VARCHAR(255),
    date_depense DATE NOT NULL,
    categorie VARCHAR (50),
    id_budget INT NOT NULL,
    FOREIGN KEY (id_budget) REFERENCES budget(id_budget)
);

ALTER TABLE depense ADD COLUMN categorie VARCHAR (50);
CREATE TABLE epargne (
    id_epargne INT AUTO_INCREMENT PRIMARY KEY,
    montant INT NOT NULL,
    date_epargne DATE NOT NULL
);

INSERT INTO budget (montant, date_budget)
VALUES (50000, '2026-12-01');

INSERT INTO budget ( id_budget,montant,date_budget)
VALUES (999,10000,'2026-12-01');

INSERT INTO depense (montant, description, date_depense, id_budget)
VALUES (10000, 'Déjeuner', '2026-12-01', 1);

INSERT INTO epargne (montant, date_epargne)
VALUES (5000, '2026-12-01');