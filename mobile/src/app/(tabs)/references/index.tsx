import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { API, api, libelle, type Reference } from "@/lib/api";

export default function ReferencesScreen() {
    const [references, setReferences] = useState<Reference[]>([]);
    const [erreur, setErreur] = useState<string | null>(null);
    const router = useRouter();

    // rechargée à chaque retour sur l'onglet (après une création ou une suppression)
    useFocusEffect(useCallback(() => {
        api<Reference[]>("/reference/all")
            .then((liste) => { setReferences(liste); setErreur(null); })
            .catch((e: Error) => setErreur(e.message));
    }, []));

    return (
        <FlatList
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={styles.contenu}
            data={references}
            keyExtractor={(item) => String(item.id)}
            ListHeaderComponent={erreur ? <ThemedText style={styles.erreur}>{erreur}</ThemedText> : undefined}
            ListEmptyComponent={erreur ? undefined : <ThemedText>Aucune référence pour l’instant.</ThemedText>}
            renderItem={({ item }) => (
                <Pressable
                    accessibilityRole="button"
                    onPress={() => router.navigate({ pathname: "/references/[id]", params: { id: item.id } })}
                    style={({ pressed }) => [styles.ligne, pressed && { opacity: 0.6 }]}>
                    {item.photo ? (
                        <Image source={{ uri: `${API}/reference/${item.id}/photo?f=${item.photo}` }} style={styles.miniature} contentFit="cover" />
                    ) : (
                        <View style={[styles.miniature, styles.sansPhoto]} />
                    )}
                    <View style={styles.infos}>
                        <ThemedText type="smallBold">{item.nom}</ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                            {libelle(item.emplacement)} · {item.code}
                        </ThemedText>
                    </View>
                    <ThemedText type="subtitle" style={item.stock === 0 && styles.vide}>{item.stock}</ThemedText>
                </Pressable>
            )}
        />
    );
}

const styles = StyleSheet.create({
    contenu: { padding: 16, gap: 10 },
    ligne: { flexDirection: "row", alignItems: "center", borderColor: "gray", borderWidth: 1, borderRadius: 10, padding: 12, gap: 12 },
    infos: { flex: 1 },
    vide: { color: "#d9363e" },
    erreur: { color: "#d9363e", marginBottom: 8 },
    miniature: { width: 56, height: 56, borderRadius: 8 },
    sansPhoto: { borderWidth: 1, borderColor: "gray", borderStyle: "dashed" },
});
