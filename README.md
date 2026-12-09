# Wattrio Energy Graph

[![HACS](https://img.shields.io/badge/HACS-Dashboard-41BDF5.svg)](https://hacs.xyz) [![Release](https://img.shields.io/github/v/release/spikesch/wattrio-energy-graph)](https://github.com/spikesch/wattrio-energy-graph/releases)

![Wattrio Energy Graph](docs/graph-wattrio.png)

Eine Dashboard-Karte für Home Assistant. Sie zeigt in einem Grafen:

- den dynamischen Strompreis als Treppenfläche, eingefärbt nach Preisstufe (niedrig, normal, hoch)
- die billigste Zeit (beste Preisperiode von Tibber Prices) als grünes Band
- den Ladestand mehrerer Akkus als Linien
- den Netzbezug je Stunde als hohle Balken mit Wert
- die PV-Leistung als Fläche
- die aktuellen Werte an der Jetzt-Linie
- mit ‹ und › neben dem Titel tageweise zurückblättern; jeder frühere Tag erscheint von 0 bis 24 Uhr, „heute“ springt zurück zur aktuellen Ansicht
- per Klick oder Tippen unten auf die Balken einer Stunde: was in dieser Stunde gekauft wurde, was es ungefähr gekostet hat und wohin es ging

Wie Wattrio Energiefluss zeigt der Graf beides, **Leistung** und **Energie**: PV als momentane Leistung (W/kW), Netzbezug und Verbraucher als Energie je Stunde (kWh). Beide teilen sich eine Skala, denn 1 kWh in einer Stunde entspricht im Mittel 1 kW.

Die Karte ist eine optionale Erweiterung zu [Wattrio Energiefluss](https://github.com/spikesch/energiefluss), läuft aber auch allein.

## Mit Wattrio

Ist Wattrio Energiefluss installiert, übernimmt die Karte Akkus, PV-Leistung, Netzbezug und den Strompreis-Sensor automatisch:

```yaml
type: custom:wattrio-energy-graph-card
```

Ab Wattrio Energiefluss 0.8.2 erscheint der Graf außerdem von selbst auf der Wattrio-Seite in der Seitenleiste, unter dem Energiefluss. Dafür muss nichts eingetragen werden.

![Wattrio-Seite mit Energiefluss und Energy Graph](docs/wattrio-page.png)

## Eine Stunde im Detail

Ein Klick (auf dem Handy: Tippen) unten auf die Balken einer Stunde zeigt, was in dieser Stunde gekauft wurde:

- **Gekauft**: Energie aus dem Netz und die ungefähren Kosten. Gerechnet wird in 5-Minuten-Schritten mit dem jeweils gültigen Preis; fehlen diese Werte, mit dem Stundenmittel.
- **Wohin ging der Kauf**: ins Haus, in die Akkus (je Akku) und was sich nicht zuordnen lässt. Die Aufteilung kommt aus der Energiebilanz der Stunde: PV und Akkus decken das Haus zuerst, der Rest des Hauses kam aus dem Netz, der übrige Kauf ging in die Akkus.
- **Verbrauch im Haus**: die Verbraucher mit ihrem echten Verbrauch, egal ob aus Netz, PV oder Akku, dazu „nicht erfasst“. Akkuladen zählt nicht zum Hausverbrauch.

> **Hinweis zu den Kosten:** Die Euro-Beträge sind ungefähre Werte aus den Messungen in Home Assistant. Sie sind keine Abrechnung und nicht als Nachweis gegenüber dem Energieversorger geeignet.

Mit Wattrio kommen Verbraucher, Hausverbrauch und Akkuleistung automatisch. Ohne Wattrio trägt man die Energiezähler der Verbraucher unter `consumers` ein. Die Zähler brauchen eine Langzeitstatistik (`state_class: total_increasing`).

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

Mit `theme: neon` gibt es die Karte auch in Ampelfarben mit Neon-Balken:

![Farbwelt Neon](docs/graph-neon.png)

## Optionen

Die Optionen ändert man über „Dashboard bearbeiten“ im Karteneditor oder in YAML. Das dürfen in Home Assistant nur Administratoren; in der Karte selbst lässt sich nichts verstellen.

| Option | Standard | Bedeutung |
|---|---|---|
| `theme` | `wattrio` | `wattrio` (Navy-Glas wie Wattrio) oder `neon` (Ampelfarben, Neon-Balken) |
| `title` | `Wattrio Energie & Preise` | Überschrift |
| `hours_back` | `24` | Stunden Vergangenheit |
| `height` | `340` | Höhe des Grafen in Pixeln |
| `refresh_minutes` | `5` | Daten alle so viele Minuten neu laden |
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

Beim Zurückblättern holt die Karte die Preise bei Tibber Prices über den Dienst `get_price`, sonst aus dem Verlauf des Preis-Sensors; die Preisstufe rechnet sie dann selbst.

Liefert die Quelle keine Preisstufe, rechnet die Karte sie selbst: Stundenmittel gegen das Mittel der letzten 24 Stunden, ±10 %.

## Installation

**HACS:** HACS öffnen, nach „Wattrio Energy Graph“ suchen und herunterladen. Solange die Karte noch nicht im HACS-Standardverzeichnis steht: oben rechts ⋮ → *Benutzerdefinierte Repositories* → `https://github.com/spikesch/wattrio-energy-graph`, Typ *Dashboard*. HACS trägt die Ressource selbst ein.

**Von Hand:** `wattrio-energy-graph.js` aus dem neuesten Release nach `/config/www/` kopieren und unter *Einstellungen → Dashboards → ⋮ → Ressourcen* als `/local/wattrio-energy-graph.js` (JavaScript-Modul) eintragen.

Die Beispielbilder zeigen erfundene Daten.

## Lizenz

GPL-3.0-or-later mit einer zusätzlichen Bedingung nach Abschnitt 7 b, siehe [LICENSE](LICENSE) und [ADDITIONAL-TERMS.md](ADDITIONAL-TERMS.md).

---

## English

A Home Assistant dashboard card that shows dynamic electricity prices (coloured by price level), battery state of charge, hourly grid import (hollow bars) and PV power in one graph, with current values at the "now" line. With Tibber Prices the cheapest time (best price period) is marked as a green band. The ‹ and › buttons next to the title page back day by day, each earlier day shown from midnight to midnight; "heute" returns to the live view. Clicking or tapping low on an hour's bars shows what was bought in that hour, its approximate cost and where it went (house, batteries); the amounts are estimates from Home Assistant's measurements, not a bill.

It is an optional companion to [Wattrio Energiefluss](https://github.com/spikesch/energiefluss): with Wattrio installed it picks up batteries, PV, grid import and the price sensor automatically, and from Wattrio 0.8.2 on it also appears on the Wattrio sidebar page below the energy flow. Without Wattrio, set the sensors in the card editor (`batteries`, `pv`, `grid_import`, `price_entity`, `consumers`). Price sources: Tibber Prices (with levels), Tibber core, Nordpool, or any price sensor's history. Themes: `wattrio` (navy glass) and `neon`.

Install through HACS (category *Dashboard*) or copy `wattrio-energy-graph.js` to `/config/www/` and add it as a JavaScript module resource. Only Home Assistant administrators can change the card's options (dashboard edit mode). The screenshots show made-up data.
