package edu.estiam.stock3d;

import edu.estiam.stock3d.dao.MouvementStockDao;
import edu.estiam.stock3d.dao.ReferenceDao;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/*
 * Tests d'intégration sur la vraie base (docker compose up -d avant de lancer).
 * Données de départ (data-init.sql) :
 *   référence 1 : stock 12, emplacement 1
 *   référence 2 : stock 3,  emplacement 2
 *   24 emplacements, dont 22 libres
 * @Transactional : chaque test est annulé à la fin, ils ne se marchent pas dessus.
 */
@SpringBootTest
@Transactional
class Stock3dApplicationTests {

    @Autowired
    WebApplicationContext context;

    @Autowired
    ReferenceDao referenceDao;

    @Autowired
    MouvementStockDao mouvementStockDao;

    MockMvc mvc;

    @BeforeEach
    void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    // --- Stock ---

    @Test
    void retirerDansLaLimiteDuStock_metAJourLeStock() throws Exception {
        mvc.perform(post("/reference/2/mouvement").contentType(MediaType.APPLICATION_JSON).content("{\"quantite\": -2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stock").value(1));
    }

    @Test
    void retirerPlusQueLeStock_refuseEtStockInchange() throws Exception {
        mvc.perform(post("/reference/2/mouvement").contentType(MediaType.APPLICATION_JSON).content("{\"quantite\": -5}"))
                .andExpect(status().isBadRequest());

        mvc.perform(get("/reference/2"))
                .andExpect(jsonPath("$.stock").value(3));
    }

    // --- Création ---

    @Test
    void creerSurEmplacementLibre_genereUnCodeEtTraceLeStockInitial() throws Exception {
        mvc.perform(post("/reference").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\": \"Vase\", \"stock\": 4, \"emplacement\": {\"id\": 3}}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value(startsWith("REF-")))
                .andExpect(jsonPath("$.stock").value(4));

        assertEquals(3, mouvementStockDao.count());
    }

    @Test
    void creerSurEmplacementOccupe_refuse() throws Exception {
        mvc.perform(post("/reference").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\": \"Doublon\", \"stock\": 1, \"emplacement\": {\"id\": 1}}"))
                .andExpect(status().isConflict());
    }

    @Test
    void creerSansNomOuAvecStockNegatif_refuseEtRienNEstCree() throws Exception {
        mvc.perform(post("/reference").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\": \"\", \"stock\": 1, \"emplacement\": {\"id\": 3}}"))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/reference").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\": \"Vase\", \"stock\": -1, \"emplacement\": {\"id\": 3}}"))
                .andExpect(status().isBadRequest());

        assertEquals(2, referenceDao.count());
    }

    // --- Scan ---

    @Test
    void scannerUnQrCodeInconnu_renvoie404() throws Exception {
        mvc.perform(get("/reference/code/REF-INCONNU"))
                .andExpect(status().isNotFound());
    }

    // --- Suppression ---

    @Test
    void supprimerUneReference_libereLEmplacementEtEffaceLesMouvements() throws Exception {
        mvc.perform(delete("/reference/1"))
                .andExpect(status().isOk());

        mvc.perform(get("/emplacement/libres"))
                .andExpect(jsonPath("$[?(@.id == 1)]").exists());

        // il ne reste que le mouvement de la référence 2
        assertEquals(1, mouvementStockDao.count());
    }

    @Test
    void supprimerUnEmplacementOccupe_refuse() throws Exception {
        mvc.perform(delete("/emplacement/1"))
                .andExpect(status().isConflict());

        mvc.perform(get("/emplacement/all"))
                .andExpect(jsonPath("$.length()").value(24));
    }

    // --- Photo ---

    @Test
    void envoyerUnFichierQuiNEstPasUneImage_refuse() throws Exception {
        MockMultipartFile texte = new MockMultipartFile("photo", "notes.txt", "text/plain", "pas une image".getBytes());

        mvc.perform(multipart("/reference/1/photo").file(texte))
                .andExpect(status().isBadRequest());
    }
}
