import { File, UploadType } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";

// Adresse IP du pc sur lequel tourne le backend, A MODIFIER
export const API = "http://172.20.10.2:8080";

export type Emplacement = { id: number; etagere: string; niveau: number; position: number };

export type Reference = {
    id: number;
    code: string;
    nom: string;
    description: string | null;
    photo: string | null;
    stock: number;
    dateCreation: string;
    emplacement: Emplacement;
};

export const libelle = (e: Emplacement) => `${e.etagere}-${e.niveau}-${e.position}`;

// fetch + JSON, et lève une erreur avec le message renvoyé par le backend
export async function api<T>(chemin: string, init?: RequestInit): Promise<T> {
    const reponse = await fetch(API + chemin, init);
    if (!reponse.ok) {
        const erreur = await reponse.json().catch(() => null);
        throw new Error(erreur?.message ?? `Erreur ${reponse.status}`);
    }
    const texte = await reponse.text();
    return (texte ? JSON.parse(texte) : null) as T;
}

export const envoyer = (body: unknown, method = "POST"): RequestInit => ({
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
});

export async function choisirPhoto(source: "camera" | "galerie") {
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: "images", quality: 0.5 };

    if (source === "camera") {
        const { granted } = await ImagePicker.requestCameraPermissionsAsync();
        if (!granted) {
            Alert.alert("Accès à la caméra refusé");
            return null;
        }
    }

    const resultat = source === "camera"
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

    return resultat.canceled ? null : resultat.assets[0];
}

export async function envoyerPhoto(id: number, photo: ImagePicker.ImagePickerAsset) {
    const reponse = await new File(photo.uri).upload(`${API}/reference/${id}/photo`, {
        httpMethod: "POST",
        uploadType: UploadType.MULTIPART,
        fieldName: "photo",
        mimeType: photo.mimeType ?? "image/jpeg",
    });
    const corps = JSON.parse(reponse.body || "null");
    if (reponse.status >= 400) throw new Error(corps?.message ?? `Erreur ${reponse.status}`);
    return corps as Reference;
}
