package edu.estiam.stock3d.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Entity
public class Reference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_reference")
    protected Integer id;

    @Column(nullable = false, unique = true, length = 30)
    protected String code;

    @Column(nullable = false, length = 100)
    protected String nom;

    @Column(columnDefinition = "TEXT")
    protected String description;

    // nom du fichier dans uploads/, servi par GET /reference/{id}/photo
    protected String photo;

    @Column(columnDefinition = "INT NOT NULL CHECK (stock >= 0)")
    protected Integer stock;

    @Column(nullable = false)
    protected LocalDateTime dateCreation;

    @OneToOne(optional = false)
    @JoinColumn(name = "id_emplacement", nullable = false, unique = true)
    protected Emplacement emplacement;
}
