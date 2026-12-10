import { Pressable, StyleSheet, TextInput, type TextInputProps } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { useTheme } from "@/hooks/use-theme";

type BoutonProps = {
    titre: string;
    onPress: () => void;
    couleur?: string;
    desactive?: boolean;
};

export function Bouton({ titre, onPress, couleur = "#208AEF", desactive }: BoutonProps) {
    return (
        <Pressable
            accessibilityRole="button"
            disabled={desactive}
            onPress={onPress}
            style={({ pressed }) => [styles.bouton, { backgroundColor: couleur, opacity: desactive ? 0.4 : pressed ? 0.7 : 1 }]}>
            <ThemedText style={styles.texteBouton}>{titre}</ThemedText>
        </Pressable>
    );
}

export function Champ(props: TextInputProps) {
    const theme = useTheme();
    return (
        <TextInput
            placeholderTextColor={theme.textSecondary}
            {...props}
            style={[styles.champ, { color: theme.text, backgroundColor: theme.backgroundElement }, props.style]}
        />
    );
}

const styles = StyleSheet.create({
    bouton: { borderRadius: 10, paddingVertical: 14, paddingHorizontal: 16, alignItems: "center", flexGrow: 1 },
    texteBouton: { color: "white", fontWeight: 700 },
    champ: { borderRadius: 10, padding: 12, fontSize: 16 },
});
