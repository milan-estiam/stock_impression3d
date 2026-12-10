import { Stack } from "expo-router";

export default function EmplacementsLayout() {
    return (
        <Stack>
            <Stack.Screen name="index" options={{ title: "Emplacements" }} />
        </Stack>
    );
}
