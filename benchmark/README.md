# PlateClimb E2E

An independent iOS Simulator test fixture by kk929kk, based on [PlateClimb 1.0.1](https://github.com/likwiid/plateclimb/tree/49fdf14de67cc8fd9a0a1e23d4e748f7f0e2887a) by Gabriel Ghoussoub. Modified on 2026-12-19 under [GPL-3.0-or-later](../LICENSE). Use synthetic data on a dedicated Simulator. The injected defect is specific to this fork.

## Pick a build

| Git ref | Purpose | Summary after 20 sets | Summary after 21 sets |
| --- | --- | ---: | ---: |
| main | PC-021 injected | 20 | 20 |
| benchmark/clean | Matched control | 20 | 21 |
| 49fdf14de67cc8fd9a0a1e23d4e748f7f0e2887a | Unmodified upstream | 20 | 21 |

The two benchmark builds share the display name **PlateClimb E2E** and bundle ID `com.kk929kk.plateclimb.e2e`. The official app uses a separate ID. Run one build per simulator, or uninstall the test app before changing builds. On main the reported count is capped at 20. The SQL query, stored sets, exercise breakdown and volume stay unchanged.

## Run a fresh build

Use an Apple Silicon Mac with Xcode, an installed iOS Simulator runtime, CocoaPods, Node 20+ and npm. From a new checkout, choose the branch before installing dependencies. The original experiment used an iPhone 17 Pro Max running iOS 26.5 in English.

```sh
git clone https://github.com/kk929kk/plateclimb-e2e.git
cd plateclimb-e2e
# For a control checkout only, run git switch benchmark/clean here.
git rev-parse HEAD
npm ci
npm run typecheck
npm test -- --runInBand
npm run test:mock
npx expo run:ios --configuration Release --device
```

Select the dedicated simulator when prompted. Use a separate checkout to build the second branch. For a blind run, install in advance, disable the mock, and give the tester only [the ticket](PC-021.md) and UI access. Keep this README, source, Git history, model traces and local database outside the tester's workspace. Both branches are public, so a tester with repository access can look up the answer.

Measure from receipt of the ticket to saved evidence. Require a fresh UI observation before every tap. Retain failed attempts, tool timestamps, screenshots and model usage. Do not supply previous scripts, coordinates or decisions. Include the control in random order to measure false positives. After the verdict, check that the session has 21 completed, unskipped sets. A failure to reach the summary is incomplete.

## Optional local network fixture

The default workflow needs no mock server. For separate network trials the iOS Simulator can request a synthetic receipt when the completed workout summary opens. Only a random per-screen key crosses the loopback interface. It contains no workout details or user identifiers. This is an independent test of loading, errors and retries. The SQLite summary stays local.

Start the mock in terminal one.

```sh
npm run mock -- timeout-once
```

In terminal two enable the panel when building. Start from a fresh checkout or rebuild the JavaScript bundle after changing the flag.

```sh
EXPO_PUBLIC_MOCK_RECEIPTS=1 npx expo run:ios --configuration Release --device
```

Finish a workout. In timeout-once mode the mock saves the receipt but delays its first reply for five seconds. The app times out after three seconds. Tap **Retry receipt** on the same screen and expect **Test receipt saved**. On a newly started server with one test session, the following command should report one saved receipt.

```sh
curl -fsS http://127.0.0.1:43121/status
```

| Mock arguments | Behavior |
| --- | --- |
| ok | Success |
| ok 1000 | Delay each reply by one second |
| fail-once | First PUT per key returns HTTP 500, retry succeeds |
| timeout-once | First response arrives too late, retry uses the same key |
| error | Every PUT returns HTTP 500 |

The server listens on 127.0.0.1 only. It logs UTC timestamps, request keys, attempt numbers, response plans and saved counts. Stop with Ctrl+C. Restart to reset in-memory data. Opening a new summary screen creates a new key. The opt-in feature targets the iOS Simulator on the same Mac.

## Verification

The stats repository test supplies synthetic SQLite results for 19, 20 and 21 completed sets. Its branch-specific expected value documents the fixture. The mock suite sends real HTTP requests to ephemeral loopback ports. These tests complement the manual UI check.
