-- Grille d'exemple : étagères A et B, 3 niveaux, 4 positions = 24 emplacements
INSERT INTO emplacement (etagere, niveau, position)
SELECT e, n, p
FROM unnest(ARRAY['A', 'B']) AS e, generate_series(1, 3) AS n, generate_series(1, 4) AS p
ORDER BY e, n, p;

INSERT INTO reference (code, nom, description, stock, date_creation, id_emplacement) VALUES
    ('REF-DEMO0001', 'Support casque', 'PLA noir, 0.2 mm', 12, now(), 1),
    ('REF-DEMO0002', 'Clip câble', 'PETG blanc, lot de 10', 3, now(), 2);

INSERT INTO mouvement_stock (quantite, date_mouvement, id_reference) VALUES
    (12, now(), 1),
    (3, now(), 2);
