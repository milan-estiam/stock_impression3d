import { Image } from "expo-image";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";

import { Bouton, Champ } from "@/components/formulaire";
import { ThemedText } from "@/components/themed-text";
import { API, api, choisirPhoto, envoyer, envoyerPhoto, libelle, type Reference } from "@/lib/api";

export default function ProduitScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const [reference, setReference] = useState<Reference | null>(null);
    const [quantite, setQuantite] = useState("1");
    const [occupe, setOccupe] = useState(false);
    const router = useRouter();

    useEffect(() => {
        api<Reference>("/reference/" + id)
            .then(setReference)
            .catch((e: Error) => Alert.alert("Erreur", e.message));
    }, [id]);

    async function action(appel: () => Promise<Reference | null>) {
        setOccupe(true);
        try {
            const resultat = await appel();
            if (resultat) setReference(resultat);
        } catch (e) {
            Alert.alert("Erreur", (e as Error).message);
        } finally {
            setOccupe(false);
        }
    }

    function mouvement(signe: 1 | -1) {
        const n = parseInt(quantite, 10);
        if (!n || n <= 0) {
            Alert.alert("Saisis une quantité supérieure à 0");
            return;
        }
        action(() => api<Reference>(`/reference/${id}/mouvement`, envoyer({ quantite: signe * n })));
    }

    function photo(source: "camera" | "galerie") {
        action(async () => {
            const choisie = await choisirPhoto(source);
            return choisie ? envoyerPhoto(Number(id), choisie) : null;
        });
    }

    function supprimer() {
        Alert.alert("Supprimer la référence ?", "L'emplacement sera libéré et l'historique effacé.", [
            { text: "Annuler", style: "cancel" },
            {
                text: "Supprimer",
                style: "destructive",
                onPress: () => api("/reference/" + id, { method: "DELETE" })
                    .then(() => router.back())
                    .catch((e: Error) => Alert.alert("Erreur", e.message)),
            },
        ]);
    }

    if (!reference) return <ThemedText style={styles.chargement}>Chargement…</ThemedText>;

    return (
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.contenu}>
            <Stack.Screen options={{ title: reference.nom }} />

            {reference.photo ? (
                <Image
                    // le nom du fichier change à chaque nouvelle photo, donc l'image se rafraîchit
                    source={{ uri: `${API}/reference/${reference.id}/photo?f=${reference.photo}` }}
                    style={styles.photo}
                    contentFit="cover"
                    accessibilityLabel={"Photo de " + reference.nom}
                />
            ) : (
                <View style={[styles.photo, styles.sansPhoto]}>
                    <ThemedText themeColor="textSecondary">Pas de photo</ThemedText>
                </View>
            )}
            <View style={styles.ligne}>
                <Bouton titre="📷 Photo" onPress={() => photo("camera")} desactive={occupe} couleur="#60646C" />
                <Bouton titre="🖼 Galerie" onPress={() => photo("galerie")} desactive={occupe} couleur="#60646C" />
            </View>

            <ThemedText type="subtitle">{reference.nom}</ThemedText>
            {reference.description ? <ThemedText themeColor="textSecondary">{reference.description}</ThemedText> : null}

            <View style={styles.encart}>
                <ThemedText type="small" themeColor="textSecondary">Emplacement</ThemedText>
                <ThemedText type="title">{libelle(reference.emplacement)}</ThemedText>
            </View>

            <View style={styles.encart}>
                <ThemedText type="small" themeColor="textSecondary">Stock actuel</ThemedText>
                <ThemedText type="title" style={reference.stock === 0 && styles.vide}>{reference.stock}</ThemedText>
                <Champ
                    value={quantite}
                    onChangeText={setQuantite}
                    keyboardType="number-pad"
                    accessibilityLabel="Quantité à ajouter ou retirer"
                    style={styles.quantite}
                />
                <View style={styles.ligne}>
                    <Bouton titre="− Retirer" onPress={() => mouvement(-1)} desactive={occupe} couleur="#d9363e" />
                    <Bouton titre="+ Ajouter" onPress={() => mouvement(1)} desactive={occupe} couleur="#2b9a3e" />
                </View>
            </View>

            <View style={[styles.encart, styles.qr]}>
                <ThemedText type="small" themeColor="textSecondary">Étiquette à coller sur la boîte</ThemedText>
                <Image
                    source={{ uri: `${API}/reference/${reference.id}/qrcode` }}
                    style={styles.imageQr}
                    accessibilityLabel={"QR code " + reference.code}
                />
                <ThemedText type="code">{reference.code}</ThemedText>
            </View>

            <Bouton titre="Supprimer la référence" onPress={supprimer} desactive={occupe} couleur="#d9363e" />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    chargement: { textAlign: "center", marginTop: 100 },
    contenu: { padding: 16, gap: 12, paddingBottom: 40 },
    photo: { width: "100%", aspectRatio: 4 / 3, borderRadius: 12 },
    sansPhoto: { borderWidth: 1, borderColor: "gray", borderStyle: "dashed", alignItems: "center", justifyContent: "center" },
    ligne: { flexDirection: "row", gap: 10 },
    encart: { borderColor: "gray", borderWidth: 1, borderRadius: 12, padding: 14, gap: 8 },
    quantite: { textAlign: "center", fontSize: 22 },
    vide: { color: "#d9363e" },
    qr: { alignItems: "center" },
    imageQr: { width: 220, height: 220, backgroundColor: "white" },
});
