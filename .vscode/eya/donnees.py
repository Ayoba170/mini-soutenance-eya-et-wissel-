"""Gestion de la sauvegarde locale des villes dans data.json."""
import json
from pathlib import Path

FICHIER = Path(__file__).with_name("data.json")


def charger():
    """Charge la liste des villes. Retourne [] au premier lancement."""
    try:
        with FICHIER.open("r", encoding="utf-8") as fichier:
            donnees = json.load(fichier)
        if not isinstance(donnees, list):
            print("Le fichier de données est invalide : une liste était attendue.")
            return []
        return donnees
    except FileNotFoundError:
        return []
    except json.JSONDecodeError:
        print("Le fichier data.json est illisible. Une liste vide sera utilisée.")
        return []


def sauvegarder(villes):
    """Enregistre les villes au format JSON."""
    with FICHIER.open("w", encoding="utf-8") as fichier:
        json.dump(villes, fichier, ensure_ascii=False, indent=2)


def ajouter(villes, ville):
    """Ajoute une ville si elle n'est pas déjà enregistrée."""
    cle = (ville.get("nom", "").casefold(), ville.get("pays", "").casefold())
    if any((v.get("nom", "").casefold(), v.get("pays", "").casefold()) == cle for v in villes):
        return False
    villes.append(ville)
    sauvegarder(villes)
    return True


def supprimer(villes, numero):
    """Supprime une ville à partir de son numéro affiché (1, 2, ...)."""
    if numero < 1 or numero > len(villes):
        return False
    villes.pop(numero - 1)
    sauvegarder(villes)
    return True
