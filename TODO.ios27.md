# Xcode 27 / iOS 27 빌드 대응 (2026-09-23)

> **2026-12-23: Expo SDK 58 업그레이드로 아래 우회 방법은 더 이상 필요 없다.** `npx expo run:ios`를 그대로 사용한다.
> SDK 55에서 만든 `ios/` 폴더가 남아 있으면 `npx expo prebuild --clean -p ios`로 다시 만든다.
> 1~3번과 빌드 명령은 기록용이다. 실기기 확인이 끝나면 이 문서를 삭제해도 된다.

Xcode 27(iOS 27 SDK) 환경에서 Expo SDK 55 모바일 앱을 실기기(iOS 27.0)에 빌드·실행하면서 겪은 문제 세 가지와 해결 방법을 정리한다.

## 환경

- Xcode 27.0 (27A266a), iPhone iOS 27.0
- Expo SDK 55 (`expo` 55.0.6, `@expo/cli` 55.0.16)
- 번들 ID: `com.jaehwang.travelcompanion`, 팀: `L59W2KC2PH`

> 주의: `apps/mobile/.gitignore`가 `/ios` 폴더 전체를 제외하므로 아래 변경은 git에 기록되지 않는다.
> `npx expo prebuild --clean`으로 `ios/`를 다시 만들면 모두 사라지므로 이 문서를 보고 다시 적용해야 한다.

---

## 1. `npx expo run:ios`가 바로 실패함

### 증상

```
CommandError: Can't determine id of Simulator app; the Simulator is most likely not installed on this machine.
```

`--device`로 실기기 빌드를 해도 같은 에러로 중단된다.

### 원인

- Xcode 27에서 `Simulator.app`이 `DeviceHub.app`으로 바뀌었다.
  - 위치: `/Applications/Xcode.app/Contents/Applications/DeviceHub.app`
  - 번들 ID: `com.apple.dt.Devices` (기존 `com.apple.iphonesimulator`)
- Expo CLI는 시작할 때 `osascript -e 'id of app "Simulator"'`로 Simulator 앱 ID를 확인하는데, 이 조회가 실패한다.
  - 관련 코드: `@expo/cli/build/src/start/doctor/apple/SimulatorAppPrerequisite.js`
- 시뮬레이터 자체(`xcrun simctl`, iOS 26.2~27.0 런타임)는 정상 설치되어 있다.

### Expo 버전별 지원 현황

| `@expo/cli` 버전 | DeviceHub 인식 |
|---|---|
| 55.0.16 (설치됨), 55.0.36 (SDK 55 최신) | ❌ |
| 56.1.26 (SDK 56), 57.0.26 (SDK 57) | ✅ |

### 해결

Expo CLI를 거치지 않고 `xcodebuild` + `devicectl`로 직접 빌드·설치한다. 아래 "빌드·설치 명령"을 참고한다.

---

## 2. JS 번들 단계에서 빌드 실패 (Xcode, xcodebuild 공통)

### 증상

```
error: Sandbox: node(68046) deny(1) file-read-data .../ios/build/...
error: Sandbox: node(...) deny(1) file-write-create .../Release-iphoneos/main.jsbundle
Command PhaseScriptExecution failed with a nonzero exit code
Error: EPERM: operation not permitted, unlink '.../main.jsbundle'
```

네이티브 컴파일(Pods, Swift)은 성공하고 `Bundle React Native code and images` 단계에서만 실패한다.

### 원인

- 프로젝트 설정 `ENABLE_USER_SCRIPT_SANDBOXING = YES` 때문에 빌드 스크립트가 `/usr/bin/sandbox-exec` 안에서 실행된다.
- 샌드박스 안에서는 미리 선언한 입력·출력 파일만 접근할 수 있는데, React Native 번들 스크립트(node)는 `node_modules`, 프로젝트 폴더, 빌드 폴더의 파일을 폭넓게 읽고 쓴다.

### 해결

`ios/TravelCompanion.xcodeproj/project.pbxproj`에서 Debug·Release 두 곳의 설정을 바꿨다.

```
ENABLE_USER_SCRIPT_SANDBOXING = NO;
```

Xcode UI에서는 TravelCompanion 타깃 → Build Settings → "User Script Sandboxing" → No로 바꾸면 된다.

---

## 3. 앱 실행 직후 크래시

### 증상

앱을 설치하면 실행하자마자 종료된다. 기기의 크래시 로그 내용:

```
Exception: EXC_BREAKPOINT (SIGTRAP)
UIKitCore  ___UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption_block_invoke
UIKitCore  -[UIApplication workspace:didCreateScene:withTransitionContext:completion:]
```

Xcode에서 실행하면 디버거가 SIGTRAP을 잡아 이 지점에서 일시정지된다(이때는 크래시 로그가 남지 않는다).

### 원인

- iOS 27 SDK로 빌드한 앱은 UIScene 생명주기를 반드시 써야 한다. Apple이 iOS 26에서 예고한 변경이다.
- 기존 앱은 `Info.plist`에 `UIApplicationSceneManifest`가 없고, `AppDelegate`가 직접 `UIWindow`를 만드는 예전 방식이었다.

### Expo 지원 현황

| Expo | UIScene 지원 |
|---|---|
| SDK 55, 56, 57 (정식 버전) | ❌ 템플릿에 scene 설정 없음 |
| SDK 58 canary (2026-09-09) | ✅ `SceneDelegate.swift`(`ExpoAppSceneDelegate` 상속) + `Info.plist` manifest |

### 해결

SDK 58 canary의 `ExpoAppSceneDelegate`(`expo/ios/AppDelegates/ExpoAppSceneDelegate.swift`)를 SDK 55에 맞게 옮겼다.

**`ios/TravelCompanion/SceneDelegate.swift` (신규)**
- `scene(_:willConnectTo:options:)`에서 `UIWindow(windowScene:)`를 만들고 `AppDelegate.reactNativeFactory`로 React Native를 시작한다.
- 만든 window를 `AppDelegate.window`에도 넣는다. `UIApplication.shared.delegate?.window`를 읽는 모듈(expo-system-ui 등) 때문이다.
- 콜드 스타트 URL과 Universal Link를 `connectionOptions`에서 꺼내 launchOptions로 다시 만들어 전달한다. `Linking.getInitialURL()`이 launchOptions만 읽기 때문이다.
- scene 생명주기 이벤트(active/resign/foreground/background), `openURLContexts`, `continue userActivity`를 `ExpoAppDelegateSubscriberManager`와 `RCTLinkingManager`로 전달한다.
- `ExpoModulesCore`는 `internal import`로 가져온다. `AppDelegate.swift`의 `internal import Expo`와 접근 수준이 같아야 하며, 다르면 `ambiguous implicit access level` 컴파일 에러가 난다.

**`ios/TravelCompanion/AppDelegate.swift`**
- `didFinishLaunchingWithOptions`에서 window를 만들고 `factory.startReactNative(...)`를 호출하던 코드를 제거했다(SceneDelegate로 이동).
- factory 생성과 Google Maps API 키 설정은 그대로 둔다.

**`ios/TravelCompanion/Info.plist`**

```xml
<key>UIApplicationSceneManifest</key>
<dict>
  <key>UIApplicationSupportsMultipleScenes</key>
  <false/>
  <key>UISceneConfigurations</key>
  <dict>
    <key>UIWindowSceneSessionRoleApplication</key>
    <array>
      <dict>
        <key>UISceneConfigurationName</key>
        <string>Default Configuration</string>
        <key>UISceneDelegateClassName</key>
        <string>$(PRODUCT_MODULE_NAME).SceneDelegate</string>
      </dict>
    </array>
  </dict>
</dict>
```

**`ios/TravelCompanion.xcodeproj/project.pbxproj`**
- `SceneDelegate.swift`의 PBXFileReference, PBXBuildFile, TravelCompanion 그룹, Sources 빌드 단계 항목을 추가했다.

### 확인 결과

- Release 빌드 성공, 실기기 설치·실행 정상 동작 확인.
- 딥링크(`travel-companion://`), OAuth 로그인 리다이렉트, 백그라운드/포그라운드 전환은 별도로 확인하지 않았다. 문제가 생기면 SceneDelegate의 이벤트 전달 부분부터 확인한다.

---

## 빌드·설치 명령

`apps/mobile/ios`에서 실행한다. 기기 ID는 `xcrun devicectl list devices`로 확인한다.

```bash
# Release 빌드 (JS 번들 포함, .env.production 사용)
xcodebuild -workspace TravelCompanion.xcworkspace -scheme TravelCompanion -configuration Release \
  -destination 'id=00008120-001C29A83CB8201E' -derivedDataPath build -allowProvisioningUpdates build

# 설치
xcrun devicectl device install app --device 00008120-001C29A83CB8201E \
  build/Build/Products/Release-iphoneos/TravelCompanion.app

# 실행
xcrun devicectl device process launch --device 00008120-001C29A83CB8201E com.jaehwang.travelcompanion
```

- 처음 설치할 때는 아이폰의 **설정 → 일반 → VPN 및 기기 관리**에서 개발자 인증서를 신뢰해야 실행된다.
- 크래시 로그 가져오기:
  ```bash
  xcrun devicectl device copy from --device <기기ID> --domain-type systemCrashLogs --source / --destination <폴더>
  ```

---

## Expo SDK 58 업그레이드 결과 (2026-12-23)

- [x] Expo SDK 58.1.5 / React Native 0.88.2로 업그레이드
- [x] `prebuild`가 공식 `SceneDelegate`(`ExpoAppSceneDelegate` 상속), `ExpoReactNativeFactoryProvider`, `UIApplicationSceneManifest`를 생성함
- [x] Xcode 27.3 / iOS 27.3 시뮬레이터에서 `npx expo run:ios --configuration Release` 빌드·실행 확인
- [x] `ENABLE_USER_SCRIPT_SANDBOXING`: SDK 58 템플릿은 이 값을 지정하지 않으며, 수정 없이 JS 번들 단계가 성공함
- [x] 실기기(iPhone 15 Plus, iOS 27.2.1) Release 빌드·실행, 로그인된 상태로 메인 화면 진입
  - 처음에는 실행 직후 크래시했다. RN 0.88이 제거한 `InteractionManager`를 `@react-navigation/stack` 7.8.5가 호출한 것이 원인이며, React Navigation을 7.x 최신으로 올려 해결했다. 회귀 테스트: `src/navigation/__tests__/stackTransition.test.tsx`
- [x] (실기기, 사용자 확인) Google 로그인 리다이렉트(딥링크), 지도, 사진 선택·업로드, 사진 뷰어 제스처
- [x] Detox E2E 6개 통과 (iPhone 17 Pro, iOS 26.4 시뮬레이터)
