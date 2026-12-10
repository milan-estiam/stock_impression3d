package edu.estiam.stock3d.controller;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import edu.estiam.stock3d.dao.EmplacementDao;
import edu.estiam.stock3d.dao.MouvementStockDao;
import edu.estiam.stock3d.dao.ReferenceDao;
import edu.estiam.stock3d.model.Emplacement;
import edu.estiam.stock3d.model.MouvementStock;
import edu.estiam.stock3d.model.Reference;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("reference")
public class ReferenceController {

    protected static final Path DOSSIER_PHOTOS = Path.of("uploads");

    protected final ReferenceDao referenceDao;
    protected final EmplacementDao emplacementDao;
    protected final MouvementStockDao mouvementStockDao;

    @GetMapping("/all")
    public List<Reference> all() {
        return referenceDao.findAllByOrderByNomAsc();
    }

    @GetMapping("/{id}")
    public Reference read(@PathVariable int id) {
        return trouver(id);
    }

    // appelé après le scan d'un QR code
    @GetMapping("/code/{code}")
    public Reference readByCode(@PathVariable String code) {
        return referenceDao.findByCode(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "QR code inconnu"));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<Reference> create(@RequestBody Reference nouvelle) {

        if (nouvelle.getNom() == null || nouvelle.getNom().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le nom est obligatoire");
        }
        if (nouvelle.getStock() == null || nouvelle.getStock() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le stock initial doit être positif ou nul");
        }
        if (nouvelle.getEmplacement() == null || nouvelle.getEmplacement().getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L'emplacement est obligatoire");
        }

        Emplacement emplacement = emplacementDao.findById(nouvelle.getEmplacement().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Emplacement inconnu"));

        if (referenceDao.existsByEmplacementId(emplacement.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Emplacement déjà occupé");
        }

        nouvelle.setId(null);
        nouvelle.setNom(nouvelle.getNom().trim());
        nouvelle.setPhoto(null);
        nouvelle.setEmplacement(emplacement);
        nouvelle.setDateCreation(LocalDateTime.now());
        // shortcut: 8 caractères hex aléatoires, collision improbable (la contrainte UNIQUE la bloquerait de toute façon)
        nouvelle.setCode("REF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        referenceDao.save(nouvelle);

        // le stock initial est tracé comme un premier mouvement
        if (nouvelle.getStock() > 0) {
            enregistrerMouvement(nouvelle, nouvelle.getStock());
        }

        return new ResponseEntity<>(nouvelle, HttpStatus.CREATED);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable int id) throws IOException {

        Reference reference = trouver(id);

        // les mouvements partent en cascade (ON DELETE CASCADE), l'emplacement redevient libre
        referenceDao.delete(reference);
        supprimerPhoto(reference);

        return new ResponseEntity<>(HttpStatus.OK);
    }

    // body : { "quantite": 5 } pour ajouter, { "quantite": -2 } pour retirer
    @PostMapping("/{id}/mouvement")
    @Transactional
    public Reference mouvement(@PathVariable int id, @RequestBody MouvementStock mouvement) {

        if (mouvement.getQuantite() == null || mouvement.getQuantite() == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La quantité ne peut pas être nulle");
        }

        Reference reference = referenceDao.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Référence introuvable"));

        int nouveauStock = reference.getStock() + mouvement.getQuantite();
        if (nouveauStock < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock insuffisant (" + reference.getStock() + " en stock)");
        }

        reference.setStock(nouveauStock);
        enregistrerMouvement(reference, mouvement.getQuantite());

        return reference;
    }

    @GetMapping(value = "/{id}/qrcode", produces = MediaType.IMAGE_PNG_VALUE)
    public byte[] qrcode(@PathVariable int id) throws Exception {

        BitMatrix matrice = new QRCodeWriter().encode(trouver(id).getCode(), BarcodeFormat.QR_CODE, 400, 400);
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        MatrixToImageWriter.writeToStream(matrice, "PNG", png);

        return png.toByteArray();
    }

    // multipart, champ "photo"
    @PostMapping("/{id}/photo")
    public Reference uploadPhoto(@PathVariable int id, @RequestParam("photo") MultipartFile fichier) throws IOException {

        if (fichier.isEmpty() || fichier.getContentType() == null || !fichier.getContentType().startsWith("image/")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le fichier doit être une image");
        }

        Reference reference = trouver(id);

        // extension filtrée : le nom du fichier sur disque ne vient jamais du client
        String extension = StringUtils.getFilenameExtension(fichier.getOriginalFilename());
        if (extension == null || !extension.matches("[a-zA-Z0-9]{1,5}")) {
            extension = "jpg";
        }
        String nomFichier = "ref-" + id + "-" + UUID.randomUUID() + "." + extension.toLowerCase();

        Files.createDirectories(DOSSIER_PHOTOS);
        fichier.transferTo(DOSSIER_PHOTOS.resolve(nomFichier).toAbsolutePath());

        supprimerPhoto(reference);
        reference.setPhoto(nomFichier);
        referenceDao.save(reference);

        return reference;
    }

    @GetMapping("/{id}/photo")
    public ResponseEntity<Resource> photo(@PathVariable int id) {

        Reference reference = trouver(id);
        if (reference.getPhoto() == null) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }

        Resource fichier = new FileSystemResource(DOSSIER_PHOTOS.resolve(reference.getPhoto()));
        if (!fichier.exists()) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }

        return ResponseEntity.ok()
                .contentType(MediaTypeFactory.getMediaType(fichier).orElse(MediaType.APPLICATION_OCTET_STREAM))
                .body(fichier);
    }

    protected Reference trouver(int id) {
        return referenceDao.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Référence introuvable"));
    }

    protected void enregistrerMouvement(Reference reference, int quantite) {
        MouvementStock mouvement = new MouvementStock();
        mouvement.setReference(reference);
        mouvement.setQuantite(quantite);
        mouvement.setDateMouvement(LocalDateTime.now());
        mouvementStockDao.save(mouvement);
    }

    protected void supprimerPhoto(Reference reference) throws IOException {
        if (reference.getPhoto() != null) {
            Files.deleteIfExists(DOSSIER_PHOTOS.resolve(reference.getPhoto()));
        }
    }
}
