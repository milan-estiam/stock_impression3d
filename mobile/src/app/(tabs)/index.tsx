import { CameraView, useCameraPermissions } from "expo-camera";
import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { useCallback, useRef } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton } from "@/components/formulaire";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { api, type Reference } from "@/lib/api";

export default function ScannerScreen() {
    const [permission, demanderPermission] = useCameraPermissions();
    const router = useRouter();
    const focus = useIsFocused();
    const enCours = useRef(false);

    // un seul scan traité à la fois, réarmé quand on revient sur l'onglet
    useFocusEffect(useCallback(() => {
        enCours.current = false;
    }, []));

    async function onScan(code: string) {
        if (enCours.current) return;
        enCours.current = true;
        try {
            const reference = await api<Reference>("/reference/code/" + encodeURIComponent(code));
            router.navigate({ pathname: "/references/[id]", params: { id: reference.id } }, { withAnchor: true });
        } catch (e) {
            Alert.alert("Scan", (e as Error).message, [{ text: "OK", onPress: () => (enCours.current = false) }]);
        }
    }

    if (!permission) return <ThemedView style={styles.plein} />;

    if (!permission.granted) {
        return (
            <ThemedView style={[styles.plein, styles.centre]}>
                <ThemedText style={styles.texte}>L’app a besoin de la caméra pour scanner les étiquettes.</ThemedText>
                <View style={styles.bouton}>
                    <Bouton titre="Autoriser la caméra" onPress={demanderPermission} />
                </View>
            </ThemedView>
        );
    }

    return (
        <View style={styles.plein}>
            {focus && (
                <CameraView
                    style={StyleSheet.absoluteFill}
                    barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                    onBarcodeScanned={({ data }) => onScan(data)}
                />
            )}
            <SafeAreaView edges={["top"]} style={styles.bandeau}>
                <ThemedText style={styles.consigne}>Vise l’étiquette d’une boîte</ThemedText>
            </SafeAreaView>
            <View style={styles.cadre} pointerEvents="none" />
        </View>
    );
}

const styles = StyleSheet.create({
    plein: { flex: 1, backgroundColor: "black" },
    centre: { justifyContent: "center", alignItems: "center", padding: 24, gap: 16 },
    texte: { textAlign: "center" },
    bouton: { flexDirection: "row", alignSelf: "stretch" },
    bandeau: { alignItems: "center", paddingTop: 16 },
    consigne: { color: "white", backgroundColor: "rgba(0,0,0,0.5)", paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16 },
    cadre: { position: "absolute", alignSelf: "center", top: "30%", width: 240, height: 240, borderWidth: 3, borderColor: "white", borderRadius: 20 },
});
