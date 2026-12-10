import { Stack } from "expo-router";

export default function NouvelleLayout() {
    return (
        <Stack>
            <Stack.Screen name="index" options={{ title: "Nouvelle référence" }} />
        </Stack>
    );
}
