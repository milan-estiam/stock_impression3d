import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, View } from "react-native";

import { Bouton, Champ } from "@/components/formulaire";
import { ThemedText } from "@/components/themed-text";
import { api, envoyer, libelle, type Emplacement } from "@/lib/api";

export default function EmplacementsScreen() {
    const [emplacements, setEmplacements] = useState<Emplacement[]>([]);
    const [libres, setLibres] = useState<Set<number>>(new Set());
    const [etagere, setEtagere] = useState("");
    const [niveau, setNiveau] = useState("");
    const [position, setPosition] = useState("");

    const charger = useCallback(() => {
        Promise.all([api<Emplacement[]>("/emplacement/all"), api<Emplacement[]>("/emplacement/libres")])
            .then(([tous, dispo]) => {
                setEmplacements(tous);
                setLibres(new Set(dispo.map((e) => e.id)));
            })
            .catch((e: Error) => Alert.alert("Erreur", e.message));
    }, []);

    useFocusEffect(charger);

    function ajouter() {
        const n = parseInt(niveau, 10);
        const p = parseInt(position, 10);
        if (!etagere.trim() || isNaN(n) || isNaN(p)) return Alert.alert("Remplis étagère, niveau et position");

        api("/emplacement", envoyer({ etagere, niveau: n, position: p }))
            .then(() => { setPosition(""); charger(); })
            .catch((e: Error) => Alert.alert("Erreur", e.message));
    }

    function supprimer(e: Emplacement) {
        Alert.alert(`Supprimer ${libelle(e)} ?`, undefined, [
            { text: "Annuler", style: "cancel" },
            {
                text: "Supprimer",
                style: "destructive",
                onPress: () => api("/emplacement/" + e.id, { method: "DELETE" })
                    .then(charger)
                    .catch((err: Error) => Alert.alert("Erreur", err.message)),
            },
        ]);
    }

    return (
        <FlatList
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={styles.contenu}
            keyboardShouldPersistTaps="handled"
            data={emplacements}
            keyExtractor={(item) => String(item.id)}
            ListHeaderComponent={
                <View style={styles.formulaire}>
                    <ThemedText type="smallBold">Ajouter un emplacement</ThemedText>
                    <View style={styles.ligne}>
                        <Champ value={etagere} onChangeText={setEtagere} placeholder="Étagère" autoCapitalize="characters" style={styles.champ} />
                        <Champ value={niveau} onChangeText={setNiveau} placeholder="Niveau" keyboardType="number-pad" style={styles.champ} />
                        <Champ value={position} onChangeText={setPosition} placeholder="Position" keyboardType="number-pad" style={styles.champ} />
                    </View>
                    <View style={styles.ligne}>
                        <Bouton titre="Ajouter" onPress={ajouter} />
                    </View>
                    <ThemedText type="small" themeColor="textSecondary">
                        {libres.size} libre(s) sur {emplacements.length} · appui long pour supprimer
                    </ThemedText>
                </View>
            }
            renderItem={({ item }) => {
                const libre = libres.has(item.id);
                return (
                    <Pressable
                        onLongPress={() => supprimer(item)}
                        accessibilityHint="Appui long pour supprimer"
                        style={styles.emplacement}>
                        <ThemedText type="smallBold">{libelle(item)}</ThemedText>
                        <ThemedText type="small" style={{ color: libre ? "#2b9a3e" : "#d9363e" }}>
                            {libre ? "Libre" : "Occupé"}
                        </ThemedText>
                    </Pressable>
                );
            }}
        />
    );
}

const styles = StyleSheet.create({
    contenu: { padding: 16, gap: 8 },
    formulaire: { gap: 8, marginBottom: 8 },
    ligne: { flexDirection: "row", gap: 8 },
    champ: { flex: 1 },
    emplacement: { flexDirection: "row", justifyContent: "space-between", borderColor: "gray", borderWidth: 1, borderRadius: 10, padding: 12 },
});
