import { Image } from "expo-image";
import type { ImagePickerAsset } from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Bouton, Champ } from "@/components/formulaire";
import { ThemedText } from "@/components/themed-text";
import { api, choisirPhoto, envoyer, envoyerPhoto, libelle, type Emplacement, type Reference } from "@/lib/api";

export default function NouvelleScreen() {
    const [nom, setNom] = useState("");
    const [description, setDescription] = useState("");
    const [stock, setStock] = useState("0");
    const [libres, setLibres] = useState<Emplacement[]>([]);
    const [emplacementId, setEmplacementId] = useState<number | null>(null);
    const [photo, setPhoto] = useState<ImagePickerAsset | null>(null);
    const [occupe, setOccupe] = useState(false);
    const router = useRouter();

    useFocusEffect(useCallback(() => {
        api<Emplacement[]>("/emplacement/libres")
            .then((liste) => {
                setLibres(liste);
                // l'emplacement choisi a pu être pris entre-temps
                setEmplacementId((choisi) => (liste.some((e) => e.id === choisi) ? choisi : null));
            })
            .catch((e: Error) => Alert.alert("Erreur", e.message));
    }, []));

    async function creer() {
        const stockInitial = parseInt(stock, 10);
        if (!nom.trim()) return Alert.alert("Le nom est obligatoire");
        if (isNaN(stockInitial) || stockInitial < 0) return Alert.alert("Le stock initial doit être un nombre positif");
        if (emplacementId === null) return Alert.alert("Choisis un emplacement libre");

        setOccupe(true);
        try {
            const creee = await api<Reference>("/reference", envoyer({
                nom,
                description: description.trim() || null,
                stock: stockInitial,
                emplacement: { id: emplacementId },
            }));

            if (photo) {
                // la référence existe déjà : un échec de la photo ne doit pas bloquer
                await envoyerPhoto(creee.id, photo).catch(() =>
                    Alert.alert("Photo non envoyée", "Tu pourras l'ajouter depuis la page produit."));
            }

            setNom(""); setDescription(""); setStock("0"); setEmplacementId(null); setPhoto(null);
            // la page produit affiche le QR code à imprimer
            router.navigate({ pathname: "/references/[id]", params: { id: creee.id } }, { withAnchor: true });
        } catch (e) {
            Alert.alert("Erreur", (e as Error).message);
        } finally {
            setOccupe(false);
        }
    }

    async function prendrePhoto(source: "camera" | "galerie") {
        const choisie = await choisirPhoto(source);
        if (choisie) setPhoto(choisie);
    }

    return (
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
            <ThemedText type="smallBold">Nom *</ThemedText>
            <Champ value={nom} onChangeText={setNom} placeholder="ex : Support casque" />

            <ThemedText type="smallBold">Description</ThemedText>
            <Champ value={description} onChangeText={setDescription} placeholder="Matière, couleur…" multiline />

            <ThemedText type="smallBold">Stock initial *</ThemedText>
            <Champ value={stock} onChangeText={setStock} keyboardType="number-pad" />

            <ThemedText type="smallBold">Emplacement libre *</ThemedText>
            {libres.length === 0 ? (
                <ThemedText themeColor="textSecondary">Aucun emplacement libre : ajoute-en dans l’onglet Emplacements.</ThemedText>
            ) : (
                <View style={styles.grille}>
                    {libres.map((e) => {
                        const choisi = e.id === emplacementId;
                        return (
                            <Pressable
                                key={e.id}
                                accessibilityRole="radio"
                                accessibilityState={{ selected: choisi }}
                                onPress={() => setEmplacementId(e.id)}
                                style={[styles.puce, choisi && styles.puceChoisie]}>
                                <ThemedText type="smallBold" style={choisi && styles.texteChoisi}>{libelle(e)}</ThemedText>
                            </Pressable>
                        );
                    })}
                </View>
            )}

            <ThemedText type="smallBold">Photo</ThemedText>
            {photo && <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" />}
            <View style={styles.ligne}>
                <Bouton titre="📷 Photo" onPress={() => prendrePhoto("camera")} couleur="#60646C" />
                <Bouton titre="🖼 Galerie" onPress={() => prendrePhoto("galerie")} couleur="#60646C" />
            </View>

            <View style={styles.valider}>
                <Bouton titre={occupe ? "Création…" : "Créer et générer le QR code"} onPress={creer} desactive={occupe} />
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    contenu: { padding: 16, gap: 8, paddingBottom: 40 },
    grille: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    puce: { borderWidth: 1, borderColor: "gray", borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
    puceChoisie: { backgroundColor: "#208AEF", borderColor: "#208AEF" },
    texteChoisi: { color: "white" },
    photo: { width: "100%", aspectRatio: 4 / 3, borderRadius: 12 },
    ligne: { flexDirection: "row", gap: 10 },
    valider: { flexDirection: "row", marginTop: 16 },
});
