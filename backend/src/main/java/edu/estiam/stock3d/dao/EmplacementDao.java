package edu.estiam.stock3d.dao;

import edu.estiam.stock3d.model.Emplacement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EmplacementDao extends JpaRepository<Emplacement, Integer> {

    List<Emplacement> findAllByOrderByEtagereAscNiveauAscPositionAsc();

    @Query("""
            SELECT e FROM Emplacement e
            WHERE NOT EXISTS (SELECT r FROM Reference r WHERE r.emplacement = e)
            ORDER BY e.etagere, e.niveau, e.position""")
    List<Emplacement> findLibres();

    boolean existsByEtagereAndNiveauAndPosition(String etagere, Integer niveau, Integer position);
}
