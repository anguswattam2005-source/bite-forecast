# Bite forecast

## 1. Put it online (free, on a Mac)

    brew install gh node
    gh auth login -s workflow
    bash setup.sh

Run `bash setup.sh` again whenever you change something. It updates the same app and keeps your alert topic.

On your phone: open the link, then Share, Add to Home Screen. Install the ntfy app and subscribe to the topic the script prints. Anyone who has that topic can read or send alerts, so keep it private.

## 2. Turn on Google Maps

Without a key the app uses its built-in chart. With one it uses Google satellite maps, Google place search and the 3D fly-around.

1. Go to https://console.cloud.google.com, create a project and add a billing account.
2. Under APIs & Services, enable **Maps JavaScript API** and **Places API (New)**.
3. Under Credentials, create an API key. Set the website restriction to the address `setup.sh` printed, and limit the key to those two APIs.
4. Set a budget alert and a daily quota, so a busy day can't surprise you.
5. Paste the key between the quotes in `config.js` and run `bash setup.sh`.

The key is visible in the page, as with every Google Maps website. The website restriction is what protects it.

## 3. Alerts

Save places in the app, set the level and fish, tap "Copy settings for phone alerts", paste over `alerts.json`, and run `bash setup.sh`. Test without sending: `node alerts.mjs --dry`

## Swell, wind and pressure

The online version loads a fresh forecast from Open-Meteo each time it opens. `forecast.js` is a saved copy (27 Dec 2026, about nine days) used only if that feed can't be reached.

## Tuning

`engine.js` holds the weights, fish, reference beaches and monthly calendars. The page and the alerts share it. `places.js` is the built-in place list.

## Before a client uses it

- Open-Meteo's free feed is for non-commercial use only. A paid product needs its paid plan.
- Ratings are not a catch probability. Tides are not for navigation.
- Only South African size limits and closed seasons are loaded.
- The repository and page are public. GitHub pauses scheduled jobs after 60 days with no commits.
