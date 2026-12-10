package edu.estiam.stock3d.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDateTime;

@Getter
@Setter
@Entity
public class MouvementStock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_mouvement")
    protected Integer id;

    // positif = ajout, négatif = retrait
    @Column(columnDefinition = "INT NOT NULL CHECK (quantite <> 0)")
    protected Integer quantite;

    @Column(nullable = false)
    protected LocalDateTime dateMouvement;

    @ManyToOne(optional = false)
    @JoinColumn(name = "id_reference", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JsonIgnore
    protected Reference reference;
}
