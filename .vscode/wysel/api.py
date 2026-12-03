"""Communication avec l'API de géocodage Open-Meteo."""
import requests

URL = "https://geocoding-api.open-meteo.com/v1/search"


def chercher_ville(nom):
    """Recherche une ville et renvoie ses informations, ou None en cas d'échec."""
    nom = nom.strip()
    if not nom:
        print("Veuillez saisir le nom d'une ville.")
        return None

    try:
        reponse = requests.get(
            URL,
            params={"name": nom, "count": 5, "language": "fr", "format": "json"},
            timeout=10
        )
    except requests.exceptions.RequestException:
        print("Pas de connexion au réseau. Vérifiez votre connexion Internet.")
        return None

    if reponse.status_code != 200:
        print(f"Erreur du serveur Open-Meteo (code {reponse.status_code}).")
        return None

    try:
        data = reponse.json()
    except ValueError:
        print("La réponse reçue n'est pas un JSON valide.")
        return None

    resultats = data.get("results")
    if not resultats:
        print("Ville introuvable. Vérifiez l'orthographe et réessayez.")
        return None

    villes = []
    for v in resultats:
        villes.append({
            "nom": v.get("name", "Inconnu"),
            "pays": v.get("country", "Inconnu"),
            "latitude": v.get("latitude"),
            "longitude": v.get("longitude"),
            "region": v.get("admin1", "")
        })
    return villes
