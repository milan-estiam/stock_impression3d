package edu.estiam.stock3d.dao;

import edu.estiam.stock3d.model.Reference;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReferenceDao extends JpaRepository<Reference, Integer> {

    List<Reference> findAllByOrderByNomAsc();

    Optional<Reference> findByCode(String code);

    boolean existsByEmplacementId(Integer emplacementId);

    // verrouille la ligne : deux téléphones qui retirent en même temps ne peuvent pas passer le stock en négatif
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Reference r WHERE r.id = :id")
    Optional<Reference> findByIdForUpdate(@Param("id") Integer id);
}
