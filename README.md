# Lachesis for Omarchy

An Omarchy bar widget for [Lachesis](https://github.com/clickety-clacks/lachesis). The bar keeps the active Codex and Claude usage percentages visible. Open the panel to see whether each harness lasts until its next reset if you switch accounts as each one runs out, plus per-account usage, reset times, and runway. The combined Claude summary uses only accounts with comparable plans and window durations; unknown or incompatible accounts stay in the per-account list, and unknown-plan estimates are marked as account-only.

## Install

Run a Lachesis service first. This widget reads its local HTTP API on port 7843. Install the plugin with:

```sh
omarchy plugin add https://github.com/clickety-clacks/lachesis-omarchy.git --enable
```

The widget needs `bash`, `curl`, and `jq`. The widget refresh and forecast presentation tests also use Node.js.

By default, the widget reads Lachesis at `localhost:7843`. If Lachesis runs on another machine, set **Lachesis host** and **SSH user** in the widget settings. The remote user must be able to connect with SSH without an interactive prompt and run `curl` against `127.0.0.1:7843` on that machine. Leaving **SSH user** blank uses the current local username.

The widget reads the local Codex account ID from `~/.codex/auth.json` and only the Claude account UUID at `~/.claude.json` → `oauthAccount.accountUuid`. It matches the Claude UUID against the per-account `provider_account_uuid` field returned by Lachesis; that field may be null when unavailable. It does not send either file or any token to Lachesis. If the Claude UUID is missing or does not match exactly one registered account, the active Claude account is shown as unknown while the per-account details remain available.

Omarchy clones plugins from Git and updates them with a fast-forward pull. To update an installation, run `omarchy plugin update mike.lachesis-usage`. The plugin ID remains `mike.lachesis-usage` so existing Omarchy layouts and IPC shortcuts keep working.

## Check and release

Before a release, run:

```sh
bash -n fetch.sh
e2e/run hosted
jq -e '.schemaVersion == 1 and .id == "mike.lachesis-usage" and (.version | test("^[0-9]+[.][0-9]+[.][0-9]+$"))' manifest.json
```

The verify job runs the refresh journey on pull requests, main pushes, and release tags. Use `e2e/run hosted` on a disposable Linux runner with loopback port 7843 free. It starts a synthetic HTTP service, refreshes through the panel’s fetch script with a fresh home directory, checks the active account and its usage when forecast data is available or unavailable, then runs the forecast presentation tests. For a shared Linux guest, set `ORG_E2E_RUNNER` to the shared Ops launcher or put the executable `org-e2e` on `PATH`, then run `e2e/run linux`. The Linux command initializes a fresh packet with the shared scaffold and invokes its generated runner. Both commands stage the same files and discard the temporary packet after the run.

Update `manifest.json`'s version for each release. Tag the tested commit with the matching `v` prefix, then push the default branch and tag. The GitHub workflow checks the plugin and publishes a release from the tag. Omarchy installs and updates from the default branch; tags and releases provide stable reference points, but they do not pin `omarchy plugin update`.
