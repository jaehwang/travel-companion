// 빌드 대상은 특정 기기가 아닌 일반 시뮬레이터로 지정한다.
// 기기 이름만 주면 xcodebuild가 최신 iOS 런타임에서 찾으므로, 그 런타임에 해당 기기가 없으면 실패한다.
// 일반 대상은 모든 아키텍처를 빌드하므로 현재 Mac의 아키텍처로 제한한다.
const SIMULATOR_DESTINATION = '-destination "generic/platform=iOS Simulator" ARCHS=$(uname -m)';

/** @type {Detox.DetoxConfig} */
module.exports = {
  testRunner: {
    args: {
      $0: 'jest',
      config: 'e2e/jest.config.js',
    },
    jest: {
      setupTimeout: 120000,
    },
  },
  apps: {
    'ios.debug': {
      type: 'ios.app',
      binaryPath: 'ios/build/Build/Products/Debug-iphonesimulator/TravelCompanion.app',
      build: [
        'xcodebuild',
        '-workspace ios/TravelCompanion.xcworkspace',
        '-scheme TravelCompanion',
        '-configuration Debug',
        '-sdk iphonesimulator',
        SIMULATOR_DESTINATION,
        '-derivedDataPath ios/build',
        'build',
      ].join(' '),
    },
    'ios.release': {
      type: 'ios.app',
      binaryPath: 'ios/build/Build/Products/Release-iphonesimulator/TravelCompanion.app',
      build: [
        'xcodebuild',
        '-workspace ios/TravelCompanion.xcworkspace',
        '-scheme TravelCompanion',
        '-configuration Release',
        '-sdk iphonesimulator',
        SIMULATOR_DESTINATION,
        '-derivedDataPath ios/build',
        'build',
      ].join(' '),
    },
    'ios.development': {
      type: 'ios.app',
      binaryPath: 'ios/build/Build/Products/Release-iphonesimulator/TravelCompanion.app',
      // -configuration Release → Metro 불필요
      // Expo SDK 58부터 Release 빌드는 NODE_ENV와 무관하게 .env.production을 읽는다.
      // 셸 환경변수가 .env 파일보다 우선하므로 .env.development를 직접 export해 운영 API 호출을 막는다.
      build: [
        'set -a && . ./.env.development && set +a &&',
        'xcodebuild',
        '-workspace ios/TravelCompanion.xcworkspace',
        '-scheme TravelCompanion',
        '-configuration Release',
        '-sdk iphonesimulator',
        SIMULATOR_DESTINATION,
        '-derivedDataPath ios/build',
        'build',
      ].join(' '),
    },
  },
  devices: {
    simulator: {
      type: 'ios.simulator',
      device: {
        type: 'iPhone 17 Pro',
      },
    },
  },
  configurations: {
    'ios.sim.debug': {
      device: 'simulator',
      app: 'ios.debug',
    },
    'ios.sim.release': {
      device: 'simulator',
      app: 'ios.release',
    },
    'ios.sim.development': {
      device: 'simulator',
      app: 'ios.development',
    },
  },
};
