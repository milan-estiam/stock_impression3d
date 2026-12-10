package edu.estiam.stock3d.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"etagere", "niveau", "position"}))
public class Emplacement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_emplacement")
    protected Integer id;

    @Column(nullable = false, length = 10)
    protected String etagere;

    @Column(nullable = false)
    protected Integer niveau;

    @Column(nullable = false)
    protected Integer position;
}
