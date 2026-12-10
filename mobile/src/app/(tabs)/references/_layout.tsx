import { Stack } from "expo-router";

// la liste reste sous la page produit, même quand on y arrive depuis le scanner
export const unstable_settings = { anchor: "index" };

export default function ReferencesLayout() {
    return (
        <Stack>
            <Stack.Screen name="index" options={{ title: "Références" }} />
            <Stack.Screen name="[id]" options={{ title: "Produit" }} />
        </Stack>
    );
}
