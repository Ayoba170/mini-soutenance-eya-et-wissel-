"""Menu principal de City Explorer."""
import donnees
import api


def afficher(villes):
    if not villes:
        print("\nAucune ville enregistrée pour le moment.")
        return
    print("\n--- VILLES ENREGISTRÉES ---")
    for i, ville in enumerate(villes, start=1):
        region = f", {ville['region']}" if ville.get("region") else ""
        print(f"{i}. {ville['nom']} — {ville['pays']}{region}")
        print(f"   Coordonnées : {ville['latitude']}, {ville['longitude']}")


def rechercher_et_ajouter(villes):
    nom = input("\nNom de la ville à rechercher : ").strip()
    resultats = api.chercher_ville(nom)
    if not resultats:
        return
    print("\nRésultats trouvés :")
    for i, ville in enumerate(resultats, start=1):
        region = f" — {ville['region']}" if ville.get("region") else ""
        print(f"{i}. {ville['nom']} ({ville['pays']}){region}")
    choix = input("Numéro à enregistrer (Entrée pour annuler) : ").strip()
    if not choix:
        print("Ajout annulé.")
        return
    try:
        numero = int(choix)
        if numero < 1 or numero > len(resultats):
            raise ValueError
    except ValueError:
        print("Choix invalide : saisissez un numéro affiché.")
        return
    if donnees.ajouter(villes, resultats[numero - 1]):
        print(f"Ville ajoutée : {resultats[numero - 1]['nom']}.")
    else:
        print("Cette ville est déjà enregistrée.")


def supprimer_ville(villes):
    afficher(villes)
    if not villes:
        return
    choix = input("Numéro de la ville à supprimer : ").strip()
    try:
        numero = int(choix)
    except ValueError:
        print("Saisie invalide : entrez un nombre.")
        return
    if donnees.supprimer(villes, numero):
        print("Ville supprimée.")
    else:
        print("Numéro inexistant.")


def main():
    villes = donnees.charger()
    while True:
        print("\n========== CITY EXPLORER ==========")
        print("1) Afficher les villes")
        print("2) Rechercher une ville avec Open-Meteo")
        print("3) Supprimer une ville")
        print("4) Quitter")
        choix = input("Votre choix : ").strip()

        if choix == "1":
            afficher(villes)
        elif choix == "2":
            rechercher_et_ajouter(villes)
        elif choix == "3":
            supprimer_ville(villes)
        elif choix == "4":
            print("Au revoir ! Vos données sont sauvegardées dans data.json.")
            break
        else:
            print("Choix invalide. Sélectionnez une option de 1 à 4.")


if __name__ == "__main__":
    main()
