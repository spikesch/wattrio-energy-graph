# Wattrio Energy Graph

Eine Dashboard-Karte für Home Assistant. Sie zeigt in einem Grafen:

- den dynamischen Strompreis als Treppenfläche, eingefärbt nach Preisstufe (niedrig, normal, hoch)
- den Ladestand mehrerer Akkus als Linien
- den Netzbezug je Stunde als hohle Balken mit Wert
- die PV-Leistung als Fläche
- die aktuellen Werte an der Jetzt-Linie
- per Klick auf einen Balken: welche Verbraucher in dieser Stunde wie viel verbraucht haben

Wie Wattrio Energiefluss zeigt der Graf beides, **Leistung** und **Energie**: PV als momentane Leistung (W/kW), Netzbezug und Verbraucher als Energie je Stunde (kWh). Beide teilen sich eine Skala, denn 1 kWh in einer Stunde entspricht im Mittel 1 kW.

Die Karte ist eine optionale Erweiterung zu [Wattrio Energiefluss](https://github.com/spikesch/energiefluss), läuft aber auch allein.

## Mit Wattrio

Ist Wattrio Energiefluss installiert, übernimmt die Karte Akkus, PV-Leistung, Netzbezug und den Strompreis-Sensor automatisch:

```yaml
type: custom:wattrio-energy-graph-card
```

## Verbraucher je Stunde

Ein Klick auf einen Bezugsbalken öffnet eine Liste: welche Verbraucher in dieser Stunde wie viel Energie gebraucht haben, dazu Hausverbrauch, Netzbezug und „nicht erfasst“. Darunter steht getrennt, wie viel in die Akkus geladen wurde. Das zählt nicht zum Hausverbrauch. Mit Wattrio kommen die Verbraucher samt Namen und Unterverbrauchern automatisch. Ohne Wattrio trägt man ihre Energiezähler unter `consumers` ein. Die Zähler brauchen eine Langzeitstatistik (`state_class: total_increasing`).

## Ohne Wattrio

Ohne Wattrio trägt man die Sensoren im Karteneditor oder in YAML ein. Eingetragene Sensoren haben auch mit Wattrio immer Vorrang.

```yaml
type: custom:wattrio-energy-graph-card
theme: neon
batteries:
  - sensor.senec_battery_charge_percent
  - entity: sensor.hyper_2000_electric_level
    name: Zendure
pv: sensor.pv_leistung            # W oder kW
grid_import: sensor.netzbezug     # Zählerstand in kWh mit Langzeitstatistik
price_entity: sensor.strompreis   # optional, siehe Preisquellen
```

## Optionen

| Option | Standard | Bedeutung |
|---|---|---|
| `theme` | `wattrio` | `wattrio` (Navy-Glas wie Wattrio) oder `neon` (Ampelfarben, Neon-Balken) |
| `title` | `Energie & Preise` | Überschrift |
| `hours_back` | `24` | Stunden Vergangenheit |
| `height` | `340` | Höhe des Grafen in Pixeln |
| `wattrio` | `true` | Werte von Wattrio übernehmen |
| `wattrio_entry_id` | erste Instanz | bestimmte Wattrio-Instanz |
| `batteries` | von Wattrio | Ladestand-Sensoren, als Text oder `{entity, name, power}`; `power` = Akkuleistung, Laden positiv (für die Akkuzeilen beim Klick) |
| `names` | – | eigene Namen, z. B. `{sensor.xyz_soc: SENEC}` |
| `pv` | von Wattrio | PV-Leistung |
| `grid_import` | von Wattrio | Bezugszähler in kWh |
| `price_entity` | von Wattrio | Strompreis-Sensor |
| `tibber_entry_id` | automatisch | Eintrag von Tibber Prices |
| `consumers` | von Wattrio | Energiezähler (kWh) der Verbraucher für den Klick auf einen Balken |
| `home_energy` | von Wattrio | Hausverbrauch als Energiezähler (kWh) |

## Preisquellen

1. **[Tibber Prices](https://github.com/jpawlowski/hass.tibber_prices)**: Preise für gestern, heute und morgen samt Preisstufe. Die Karte findet den Eintrag selbst, wenn du Administrator bist; sonst `tibber_entry_id` setzen.
2. **Tibber (Kern-Integration)**: Verlauf des Preis-Sensors plus `tibber.get_prices` für heute und morgen.
3. **Nordpool**: Verlauf des Preis-Sensors plus die Attribute `raw_today` und `raw_tomorrow`.
4. Jeder andere Preis-Sensor: nur der Verlauf.

Liefert die Quelle keine Preisstufe, rechnet die Karte sie selbst: Stundenmittel gegen das Mittel der letzten 24 Stunden, ±10 %.

## Installation

Über HACS als benutzerdefiniertes Repository (Typ „Dashboard“) oder von Hand: `wattrio-energy-graph.js` nach `/config/www/` kopieren und als Ressource `/local/wattrio-energy-graph.js` (JavaScript-Modul) eintragen.

## Lizenz

GPL-3.0-or-later mit einer zusätzlichen Bedingung nach Abschnitt 7 b, siehe [LICENSE](LICENSE) und [ADDITIONAL-TERMS.md](ADDITIONAL-TERMS.md).

---

## English

A Home Assistant dashboard card that shows dynamic electricity prices (coloured by price level), battery state of charge, hourly grid import (hollow bars) and PV power in one graph, with current values at the "now" line. It is an optional companion to Wattrio Energiefluss: with Wattrio installed it picks up batteries, PV, grid import and the price sensor automatically; without it, set the sensors in the card editor. Price sources: Tibber Prices (with levels), Tibber core, Nordpool, or any price sensor's history.
