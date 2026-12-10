package edu.estiam.stock3d.controller;

import edu.estiam.stock3d.dao.EmplacementDao;
import edu.estiam.stock3d.dao.ReferenceDao;
import edu.estiam.stock3d.model.Emplacement;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("emplacement")
public class EmplacementController {

    protected final EmplacementDao emplacementDao;
    protected final ReferenceDao referenceDao;

    @GetMapping("/all")
    public List<Emplacement> all() {
        return emplacementDao.findAllByOrderByEtagereAscNiveauAscPositionAsc();
    }

    @GetMapping("/libres")
    public List<Emplacement> libres() {
        return emplacementDao.findLibres();
    }

    @PostMapping
    public ResponseEntity<Emplacement> create(@RequestBody Emplacement nouveau) {

        if (nouveau.getEtagere() == null || nouveau.getEtagere().isBlank()
                || nouveau.getNiveau() == null || nouveau.getPosition() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Étagère, niveau et position sont obligatoires");
        }

        nouveau.setEtagere(nouveau.getEtagere().trim().toUpperCase());

        if (emplacementDao.existsByEtagereAndNiveauAndPosition(nouveau.getEtagere(), nouveau.getNiveau(), nouveau.getPosition())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cet emplacement existe déjà");
        }

        nouveau.setId(null);
        emplacementDao.save(nouveau);

        return new ResponseEntity<>(nouveau, HttpStatus.CREATED);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable int id) {

        if (!emplacementDao.existsById(id)) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }

        if (referenceDao.existsByEmplacementId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Emplacement occupé : supprime d'abord la référence");
        }

        emplacementDao.deleteById(id);

        return new ResponseEntity<>(HttpStatus.OK);
    }
}
