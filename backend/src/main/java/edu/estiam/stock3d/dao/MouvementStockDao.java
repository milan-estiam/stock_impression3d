package edu.estiam.stock3d.dao;

import edu.estiam.stock3d.model.MouvementStock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MouvementStockDao extends JpaRepository<MouvementStock, Integer> {
}
